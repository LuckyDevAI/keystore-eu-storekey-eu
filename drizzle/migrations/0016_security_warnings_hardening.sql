REVOKE SELECT ON public.licenses FROM anon, authenticated;
GRANT SELECT (id, order_id, product_id, buyer_id, vendor_id, license_type, status, activated_at, expires_at, suspended_at, reactivated_at, max_activations, current_activations, device_ids, notes, created_at, updated_at, subscription_id, billing_blocked) ON public.licenses TO authenticated;

CREATE OR REPLACE FUNCTION public.my_license_keys()
RETURNS TABLE(id uuid, license_key text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT l.id, l.license_key FROM public.licenses l
  WHERE auth.uid() IS NOT NULL AND (
    l.vendor_id = auth.uid()
    OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')
    OR (l.buyer_id = auth.uid() AND l.status = 'active' AND NOT l.billing_blocked
        AND (l.expires_at IS NULL OR l.expires_at > now()))
  );
$$;
REVOKE ALL ON FUNCTION public.my_license_keys() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_license_keys() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.login_lock_minutes(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_login_failure(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.clear_login_failures(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.login_lock_minutes(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_login_failure(text) TO service_role;

CREATE OR REPLACE FUNCTION public.reset_login_failures(p_email text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
AS $$ DELETE FROM login_attempts WHERE email_hash = md5(lower(trim(p_email))); $$;
REVOKE ALL ON FUNCTION public.reset_login_failures(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_login_failures(text) TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
   AND NOT (_role IN ('admin','manager') AND auth.uid() IS NOT NULL AND _user_id = auth.uid()
            AND coalesce(auth.jwt()->>'aal','aal1') <> 'aal2')
   AND (auth.uid() IS NULL OR _user_id = auth.uid()
        OR (coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
            AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin','manager'))))
$function$;

DROP POLICY IF EXISTS "Vendors can view own files" ON storage.objects;
CREATE POLICY "Vendors can view own files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'product-files' AND (storage.foldername(name))[1] = auth.uid()::text
  AND NOT EXISTS (SELECT 1 FROM public.blocked_accounts b WHERE b.user_id = auth.uid() AND b.is_active));

CREATE OR REPLACE FUNCTION public.prevent_self_unblock()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' AND OLD.user_id = auth.uid() THEN
    RAISE EXCEPTION 'Non puoi modificare il blocco del tuo account';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS prevent_self_unblock ON public.blocked_accounts;
CREATE TRIGGER prevent_self_unblock BEFORE UPDATE OR DELETE ON public.blocked_accounts
FOR EACH ROW EXECUTE FUNCTION public.prevent_self_unblock();