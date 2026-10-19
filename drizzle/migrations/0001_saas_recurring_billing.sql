ALTER TABLE public.products ADD COLUMN delivery_type text NOT NULL DEFAULT 'file', ADD COLUMN billing_model text NOT NULL DEFAULT 'one_time', ADD COLUMN billing_interval text, ADD COLUMN activation_url text, ADD COLUMN activation_instructions text, ADD COLUMN stripe_price_id text, ADD COLUMN billing_approved boolean NOT NULL DEFAULT false;
ALTER TABLE public.orders ADD COLUMN stripe_invoice_id text UNIQUE, ADD COLUMN subscription_id uuid;
CREATE TABLE public.billing_customers (user_id uuid PRIMARY KEY, stripe_customer_id text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.billing_customers TO authenticated;
GRANT ALL ON public.billing_customers TO service_role;
ALTER TABLE public.billing_customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Buyer reads own billing identity" ON public.billing_customers FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE TABLE public.subscriptions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), stripe_subscription_id text NOT NULL UNIQUE, stripe_customer_id text NOT NULL, product_id uuid NOT NULL REFERENCES public.products(id), buyer_id uuid NOT NULL, vendor_id uuid NOT NULL, stripe_session_id text, status text NOT NULL DEFAULT 'incomplete', current_period_start timestamptz, current_period_end timestamptz, cancel_at_period_end boolean NOT NULL DEFAULT false, commission_rate numeric NOT NULL DEFAULT 0.10, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read subscriptions" ON public.subscriptions FOR SELECT TO authenticated USING (buyer_id=auth.uid() OR vendor_id=auth.uid() OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
ALTER TABLE public.orders ADD CONSTRAINT orders_subscription_fk FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(id);
ALTER TABLE public.licenses ADD COLUMN subscription_id uuid UNIQUE REFERENCES public.subscriptions(id);
CREATE TABLE public.billing_events (event_id text PRIMARY KEY, event_type text NOT NULL, processed_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.billing_events TO service_role;
ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.validate_product_billing() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.delivery_type NOT IN ('file','saas') OR NEW.billing_model NOT IN ('one_time','subscription') THEN RAISE EXCEPTION 'Invalid delivery or billing model'; END IF;
 IF NEW.billing_model='subscription' AND (NEW.delivery_type<>'saas' OR NEW.billing_interval IS NULL OR NEW.billing_interval NOT IN ('month','year')) THEN RAISE EXCEPTION 'Recurring billing requires SaaS and month/year interval'; END IF;
 IF NEW.billing_model='one_time' THEN NEW.billing_interval:=NULL; END IF;
 IF NEW.delivery_type='saas' AND (NEW.activation_url IS NULL OR length(NEW.activation_url)>2048 OR NEW.activation_url !~ '^https://[^/@[:space:]]+([/?#].*)?$') THEN RAISE EXCEPTION 'SaaS requires HTTPS activation URL'; END IF;
 IF length(coalesce(NEW.activation_instructions,''))>2000 THEN RAISE EXCEPTION 'Activation instructions too long'; END IF;
 IF NEW.delivery_type='saas' OR NEW.billing_model='subscription' THEN
  IF auth.role()<>'service_role' AND NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')) THEN
   IF TG_OP='INSERT' THEN NEW.billing_approved:=false; NEW.stripe_price_id:=NULL; NEW.status:='draft';
   ELSE
    IF NEW.billing_approved IS DISTINCT FROM OLD.billing_approved OR NEW.stripe_price_id IS DISTINCT FROM OLD.stripe_price_id THEN RAISE EXCEPTION 'Billing approval is staff only'; END IF;
    IF ROW(NEW.name,NEW.price,NEW.currency,NEW.billing_model,NEW.billing_interval,NEW.activation_url,NEW.activation_instructions,NEW.description,NEW.delivery_type) IS DISTINCT FROM ROW(OLD.name,OLD.price,OLD.currency,OLD.billing_model,OLD.billing_interval,OLD.activation_url,OLD.activation_instructions,OLD.description,OLD.delivery_type) THEN NEW.billing_approved:=false; NEW.stripe_price_id:=NULL; NEW.status:='draft'; END IF;
    IF NEW.status='published' AND NOT NEW.billing_approved THEN RAISE EXCEPTION 'Staff approval required'; END IF;
   END IF;
  ELSIF NEW.status='published' THEN NEW.billing_approved:=true;
  END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER validate_product_billing BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.validate_product_billing();
CREATE OR REPLACE FUNCTION public.protect_subscription_license() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF (NEW.subscription_id IS NOT NULL OR (TG_OP='UPDATE' AND OLD.subscription_id IS NOT NULL)) AND auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Subscription licenses are managed by verified billing only'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER protect_subscription_license BEFORE INSERT OR UPDATE ON public.licenses FOR EACH ROW EXECUTE FUNCTION public.protect_subscription_license();
CREATE OR REPLACE FUNCTION public.apply_subscription_invoice(p_subscription_id uuid,p_invoice_id text,p_amount_cents bigint,p_payment_intent text,p_start timestamptz,p_end timestamptz,p_paid_at timestamptz) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.subscriptions; oid uuid; lid uuid; keytext text; fee numeric; existing public.orders;
BEGIN
 IF p_amount_cents<=0 OR p_end<=p_start THEN RAISE EXCEPTION 'Invalid paid invoice'; END IF;
 SELECT * INTO STRICT s FROM public.subscriptions WHERE id=p_subscription_id FOR UPDATE;
 SELECT * INTO existing FROM public.orders WHERE stripe_invoice_id=p_invoice_id;
 IF FOUND THEN RETURN existing.id; END IF;
 fee:=round((p_amount_cents::numeric/100)*s.commission_rate,2);
 INSERT INTO public.orders(product_id,buyer_id,vendor_id,amount,commission,net_amount,commission_rate,status,payout_status,paid_at,stripe_invoice_id,stripe_payment_intent_id,subscription_id,stripe_session_id)
 VALUES(s.product_id,s.buyer_id,s.vendor_id,p_amount_cents::numeric/100,fee,p_amount_cents::numeric/100-fee,s.commission_rate,'completed','owed',p_paid_at,p_invoice_id,p_payment_intent,s.id,CASE WHEN NOT EXISTS(SELECT 1 FROM public.orders WHERE subscription_id=s.id) THEN s.stripe_session_id ELSE NULL END) RETURNING id INTO oid;
 SELECT id,license_key INTO lid,keytext FROM public.licenses WHERE subscription_id=s.id;
 IF lid IS NULL THEN
  INSERT INTO public.licenses(order_id,product_id,buyer_id,vendor_id,license_type,status,expires_at,subscription_id) VALUES(oid,s.product_id,s.buyer_id,s.vendor_id,'subscription','active',p_end,s.id) RETURNING id,license_key INTO lid,keytext;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,details) VALUES(s.buyer_id,'license_issued','licenza',lid::text,jsonb_build_object('order_id',oid,'subscription_id',s.id));
 ELSE
  UPDATE public.licenses SET expires_at=greatest(expires_at,p_end),status=CASE WHEN status IN ('revoked','suspended') THEN status ELSE 'active' END WHERE id=lid;
 END IF;
 UPDATE public.orders SET license_key_delivered=keytext WHERE id=oid;
 UPDATE public.subscriptions SET current_period_start=CASE WHEN current_period_end IS NULL OR current_period_end<=p_end THEN p_start ELSE current_period_start END,current_period_end=greatest(current_period_end,p_end) WHERE id=s.id;
 RETURN oid;
END; $$;
REVOKE ALL ON FUNCTION public.apply_subscription_invoice(uuid,text,bigint,text,timestamptz,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.apply_subscription_invoice(uuid,text,bigint,text,timestamptz,timestamptz,timestamptz) TO service_role;