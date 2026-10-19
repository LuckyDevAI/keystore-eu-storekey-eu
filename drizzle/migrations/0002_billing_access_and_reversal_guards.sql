ALTER TABLE public.licenses ADD COLUMN billing_blocked boolean NOT NULL DEFAULT false;
ALTER TABLE public.orders ADD COLUMN billing_period_start timestamptz, ADD COLUMN billing_period_end timestamptz;
CREATE TABLE public.billing_charge_states (payment_intent_id text PRIMARY KEY, reversal_status text, updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.billing_charge_states TO service_role;
ALTER TABLE public.billing_charge_states ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.validate_product_billing() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE staff boolean := auth.role()='service_role' OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'); changed boolean := false;
BEGIN
 IF NEW.delivery_type NOT IN ('file','saas') OR NEW.billing_model NOT IN ('one_time','subscription') THEN RAISE EXCEPTION 'Invalid delivery or billing model'; END IF;
 IF NEW.billing_model='subscription' AND (NEW.delivery_type<>'saas' OR NEW.billing_interval IS NULL OR NEW.billing_interval NOT IN ('month','year')) THEN RAISE EXCEPTION 'Recurring billing requires SaaS and month/year interval'; END IF;
 IF NEW.billing_model='one_time' THEN NEW.billing_interval:=NULL; END IF;
 IF NEW.delivery_type='saas' AND (NEW.activation_url IS NULL OR length(NEW.activation_url)>2048 OR NEW.activation_url !~ '^https://[^/@[:space:]]+([/?#].*)?$' OR NEW.price<0.01 OR NEW.price>10000 OR NEW.currency !~* '^[a-z]{3}$') THEN RAISE EXCEPTION 'Invalid SaaS offer'; END IF;
 IF length(coalesce(NEW.activation_instructions,''))>2000 THEN RAISE EXCEPTION 'Activation instructions too long'; END IF;
 IF TG_OP='UPDATE' THEN
  changed := ROW(NEW.name,NEW.price,NEW.currency,NEW.billing_model,NEW.billing_interval,NEW.activation_url,NEW.activation_instructions,NEW.description,NEW.delivery_type) IS DISTINCT FROM ROW(OLD.name,OLD.price,OLD.currency,OLD.billing_model,OLD.billing_interval,OLD.activation_url,OLD.activation_instructions,OLD.description,OLD.delivery_type);
  IF NOT coalesce(staff,false) AND (NEW.billing_approved IS DISTINCT FROM OLD.billing_approved OR NEW.stripe_price_id IS DISTINCT FROM OLD.stripe_price_id) THEN RAISE EXCEPTION 'Billing approval is staff only'; END IF;
  IF changed THEN NEW.stripe_price_id:=NULL; END IF;
 END IF;
 IF NEW.delivery_type='saas' OR NEW.billing_model='subscription' OR (TG_OP='UPDATE' AND OLD.delivery_type='saas') THEN
  IF NOT coalesce(staff,false) THEN
   IF TG_OP='INSERT' OR changed THEN NEW.billing_approved:=false; NEW.stripe_price_id:=NULL; NEW.status:='draft'; END IF;
   IF NEW.status='published' AND NOT NEW.billing_approved THEN RAISE EXCEPTION 'Staff approval required'; END IF;
  ELSIF NEW.status='published' THEN NEW.billing_approved:=true;
  END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.protect_subscription_license() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN
  IF TG_OP='UPDATE' AND NEW.expires_at IS DISTINCT FROM OLD.expires_at AND (OLD.license_type='subscription' OR OLD.subscription_id IS NOT NULL) THEN RAISE EXCEPTION 'Expiry is managed by billing only'; END IF;
  IF NEW.subscription_id IS NOT NULL OR (TG_OP='UPDATE' AND OLD.subscription_id IS NOT NULL) THEN
   IF TG_OP='INSERT' THEN RAISE EXCEPTION 'Subscription licenses require verified billing'; END IF;
   IF NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') OR auth.uid()=OLD.vendor_id) THEN RAISE EXCEPTION 'Subscription licenses are server managed'; END IF;
   IF ROW(NEW.license_key,NEW.product_id,NEW.buyer_id,NEW.vendor_id,NEW.order_id,NEW.subscription_id,NEW.license_type,NEW.billing_blocked,NEW.expires_at) IS DISTINCT FROM ROW(OLD.license_key,OLD.product_id,OLD.buyer_id,OLD.vendor_id,OLD.order_id,OLD.subscription_id,OLD.license_type,OLD.billing_blocked,OLD.expires_at) THEN RAISE EXCEPTION 'Cannot change billing-controlled fields'; END IF;
   IF NEW.status='active' AND (NEW.billing_blocked OR NEW.expires_at<=now()) THEN RAISE EXCEPTION 'Paid access required'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.apply_subscription_invoice(p_subscription_id uuid,p_invoice_id text,p_amount_cents bigint,p_payment_intent text,p_start timestamptz,p_end timestamptz,p_paid_at timestamptz) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.subscriptions; oid uuid; lid uuid; keytext text; fee numeric; reversal text;
BEGIN
 IF p_amount_cents<=0 OR p_end<=p_start OR p_invoice_id IS NULL OR p_payment_intent IS NULL THEN RAISE EXCEPTION 'Invalid paid invoice'; END IF;
 INSERT INTO public.billing_charge_states(payment_intent_id) VALUES(p_payment_intent) ON CONFLICT DO NOTHING;
 SELECT reversal_status INTO reversal FROM public.billing_charge_states WHERE payment_intent_id=p_payment_intent FOR UPDATE;
 SELECT * INTO STRICT s FROM public.subscriptions WHERE id=p_subscription_id FOR UPDATE;
 SELECT id INTO oid FROM public.orders WHERE stripe_invoice_id=p_invoice_id;
 IF FOUND THEN RETURN oid; END IF;
 fee:=round((p_amount_cents::numeric/100)*s.commission_rate,2);
 INSERT INTO public.orders(product_id,buyer_id,vendor_id,amount,commission,net_amount,commission_rate,status,payout_status,paid_at,stripe_invoice_id,stripe_payment_intent_id,subscription_id,stripe_session_id,billing_period_start,billing_period_end)
 VALUES(s.product_id,s.buyer_id,s.vendor_id,p_amount_cents::numeric/100,fee,p_amount_cents::numeric/100-fee,s.commission_rate,coalesce(reversal,'completed'),'owed',p_paid_at,p_invoice_id,p_payment_intent,s.id,CASE WHEN NOT EXISTS(SELECT 1 FROM public.orders WHERE subscription_id=s.id) THEN s.stripe_session_id ELSE NULL END,p_start,p_end) ON CONFLICT (stripe_invoice_id) DO NOTHING RETURNING id INTO oid;
 IF oid IS NULL THEN SELECT id INTO oid FROM public.orders WHERE stripe_invoice_id=p_invoice_id; RETURN oid; END IF;
 SELECT id,license_key INTO lid,keytext FROM public.licenses WHERE subscription_id=s.id;
 IF lid IS NULL THEN
  INSERT INTO public.licenses(order_id,product_id,buyer_id,vendor_id,license_type,status,expires_at,subscription_id,billing_blocked) VALUES(oid,s.product_id,s.buyer_id,s.vendor_id,'subscription','active',p_end,s.id,reversal IS NOT NULL) RETURNING id,license_key INTO lid,keytext;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,details) VALUES(s.buyer_id,'license_issued','licenza',lid::text,jsonb_build_object('order_id',oid,'subscription_id',s.id));
 ELSE
  UPDATE public.licenses SET expires_at=greatest(expires_at,p_end),status=CASE WHEN status IN ('revoked','suspended') THEN status ELSE 'active' END WHERE id=lid;
 END IF;
 UPDATE public.licenses SET billing_blocked=EXISTS(SELECT 1 FROM public.orders WHERE subscription_id=s.id AND status IN ('refunded','partially_refunded','disputed','chargeback_lost')) WHERE id=lid;
 UPDATE public.orders SET license_key_delivered=keytext WHERE id=oid;
 UPDATE public.subscriptions SET current_period_start=CASE WHEN current_period_end IS NULL OR current_period_end<=p_end THEN p_start ELSE current_period_start END,current_period_end=greatest(current_period_end,p_end) WHERE id=s.id;
 RETURN oid;
END; $$;
CREATE OR REPLACE FUNCTION public.reconcile_billing_charge(p_payment_intent text,p_status text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid uuid;
BEGIN
 IF p_status IS NOT NULL AND p_status NOT IN ('refunded','partially_refunded','disputed','chargeback_lost') THEN RAISE EXCEPTION 'Invalid reversal status'; END IF;
 INSERT INTO public.billing_charge_states(payment_intent_id,reversal_status) VALUES(p_payment_intent,p_status) ON CONFLICT(payment_intent_id) DO UPDATE SET reversal_status=excluded.reversal_status,updated_at=now();
 SELECT subscription_id INTO sid FROM public.orders WHERE stripe_payment_intent_id=p_payment_intent LIMIT 1;
 IF sid IS NOT NULL THEN PERFORM 1 FROM public.subscriptions WHERE id=sid FOR UPDATE; END IF;
 UPDATE public.orders SET status=coalesce(p_status,'completed'),payout_status=CASE WHEN p_status IS NOT NULL THEN 'pending' ELSE payout_status END WHERE stripe_payment_intent_id=p_payment_intent;
 IF sid IS NOT NULL THEN UPDATE public.licenses SET billing_blocked=EXISTS(SELECT 1 FROM public.orders WHERE subscription_id=sid AND status IN ('refunded','partially_refunded','disputed','chargeback_lost')) WHERE subscription_id=sid; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.reconcile_billing_charge(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_billing_charge(text,text) TO service_role;
REVOKE ALL ON FUNCTION public.apply_subscription_invoice(uuid,text,bigint,text,timestamptz,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.apply_subscription_invoice(uuid,text,bigint,text,timestamptz,timestamptz,timestamptz) TO service_role;