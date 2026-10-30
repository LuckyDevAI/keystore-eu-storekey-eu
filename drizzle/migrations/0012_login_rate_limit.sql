CREATE TABLE public.login_attempts (
  id bigserial PRIMARY KEY,
  email_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.login_attempts TO service_role;
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
CREATE INDEX login_attempts_hash_time ON public.login_attempts (email_hash, created_at);

CREATE OR REPLACE FUNCTION public.login_lock_minutes(p_email text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h text := md5(lower(trim(p_email))); n int; last_at timestamptz;
BEGIN
  SELECT count(*), max(created_at) INTO n, last_at FROM login_attempts
   WHERE email_hash = h AND created_at > now() - interval '15 minutes';
  IF n >= 5 THEN
    RETURN greatest(1, ceil(extract(epoch FROM (last_at + interval '15 minutes' - now())) / 60)::int);
  END IF;
  RETURN 0;
END $$;

CREATE OR REPLACE FUNCTION public.record_login_failure(p_email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h text := md5(lower(trim(p_email)));
BEGIN
  IF length(coalesce(p_email,'')) > 320 THEN RETURN; END IF;
  DELETE FROM login_attempts WHERE created_at < now() - interval '1 day';
  IF (SELECT count(*) FROM login_attempts WHERE email_hash = h AND created_at > now() - interval '15 minutes') < 10 THEN
    INSERT INTO login_attempts(email_hash) VALUES (h);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.clear_login_failures(p_email text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM login_attempts WHERE email_hash = md5(lower(trim(p_email)))
    AND lower(trim(p_email)) = lower((SELECT email FROM auth.users WHERE id = auth.uid()));
$$;

REVOKE ALL ON FUNCTION public.login_lock_minutes(text), public.record_login_failure(text), public.clear_login_failures(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.login_lock_minutes(text), public.record_login_failure(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clear_login_failures(text) TO authenticated;