CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
   AND NOT (_role IN ('admin','manager') AND auth.uid() IS NOT NULL AND _user_id = auth.uid()
            AND coalesce(auth.jwt()->>'aal','aal1') <> 'aal2')
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
begin
  insert into public.profiles (user_id, display_name)
  values (NEW.id, coalesce(NEW.raw_user_meta_data->>'display_name', NEW.email));
  insert into public.user_roles (user_id, role) values (NEW.id, 'user');
  return NEW;
end;
$$;

CREATE OR REPLACE FUNCTION public.protect_profile_billing_fields()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
 IF auth.role() = 'service_role' OR public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
 IF TG_OP = 'INSERT' THEN
  NEW.stripe_account_id := NULL; NEW.stripe_onboarding_complete := false; NEW.commission_rate := 0.10;
 ELSIF ROW(NEW.stripe_account_id, NEW.stripe_onboarding_complete, NEW.commission_rate)
       IS DISTINCT FROM ROW(OLD.stripe_account_id, OLD.stripe_onboarding_complete, OLD.commission_rate) THEN
  RAISE EXCEPTION 'Billing fields are server managed';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_profile_billing_fields ON public.profiles;
CREATE TRIGGER protect_profile_billing_fields BEFORE INSERT OR UPDATE ON public.profiles
 FOR EACH ROW EXECUTE FUNCTION public.protect_profile_billing_fields();

CREATE OR REPLACE FUNCTION public.protect_product_publish()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
 IF auth.role() = 'service_role' OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager') THEN RETURN NEW; END IF;
 IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN
  RAISE EXCEPTION 'Staff approval required to publish';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_product_publish ON public.products;
CREATE TRIGGER protect_product_publish BEFORE INSERT OR UPDATE ON public.products
 FOR EACH ROW EXECUTE FUNCTION public.protect_product_publish();

CREATE OR REPLACE FUNCTION public.protect_buyer_license_update()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
 IF auth.role() = 'service_role' OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')
    OR auth.uid() = OLD.vendor_id THEN RETURN NEW; END IF;
 IF ROW(NEW.status, NEW.license_key, NEW.buyer_id, NEW.vendor_id, NEW.product_id, NEW.order_id, NEW.expires_at,
        NEW.license_type, NEW.max_activations, NEW.suspended_at, NEW.reactivated_at)
    IS DISTINCT FROM ROW(OLD.status, OLD.license_key, OLD.buyer_id, OLD.vendor_id, OLD.product_id, OLD.order_id, OLD.expires_at,
        OLD.license_type, OLD.max_activations, OLD.suspended_at, OLD.reactivated_at) THEN
  RAISE EXCEPTION 'License status is managed by the seller or staff';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_buyer_license_update ON public.licenses;
CREATE TRIGGER protect_buyer_license_update BEFORE UPDATE ON public.licenses
 FOR EACH ROW EXECUTE FUNCTION public.protect_buyer_license_update();

DROP POLICY IF EXISTS "Vendors can insert licenses" ON public.licenses;
DROP POLICY IF EXISTS "Admins can insert licenses" ON public.licenses;
CREATE POLICY "Admins can insert licenses" ON public.licenses FOR INSERT TO authenticated
 WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Service can insert orders" ON public.orders;