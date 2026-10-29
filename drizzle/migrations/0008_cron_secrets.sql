CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS public.cron_secrets (
  name TEXT PRIMARY KEY,
  secret TEXT NOT NULL DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.cron_secrets FROM anon, authenticated;
GRANT ALL ON public.cron_secrets TO service_role;
ALTER TABLE public.cron_secrets ENABLE ROW LEVEL SECURITY;
INSERT INTO public.cron_secrets (name) VALUES ('agente-analista') ON CONFLICT DO NOTHING;
COMMENT ON TABLE public.cron_secrets IS 'Service-only shared secrets used by scheduled jobs to call edge functions.';