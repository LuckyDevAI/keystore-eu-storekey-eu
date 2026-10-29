CREATE TABLE IF NOT EXISTS public.guardian_checks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  severita TEXT NOT NULL DEFAULT 'ok',
  checks JSONB NOT NULL DEFAULT '[]'::jsonb,
  riassunto TEXT,
  azione_prioritaria TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_guardian_checks_data ON public.guardian_checks(created_at DESC);
GRANT SELECT ON public.guardian_checks TO authenticated;
GRANT ALL ON public.guardian_checks TO service_role;
ALTER TABLE public.guardian_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff legge controlli guardiano" ON public.guardian_checks FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));

CREATE TABLE IF NOT EXISTS public.system_settings (
  chiave TEXT PRIMARY KEY,
  valore NUMERIC NOT NULL,
  descrizione TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.system_settings TO authenticated;
GRANT ALL ON public.system_settings TO service_role;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff legge impostazioni" ON public.system_settings FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
CREATE POLICY "Staff modifica impostazioni" ON public.system_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
INSERT INTO public.system_settings (chiave, valore, descrizione) VALUES
  ('budget_mensile_eur', 10, 'Tetto di spesa API mensile in euro'),
  ('costo_medio_chiamata_eur', 0.003, 'Costo medio stimato per chiamata Qwen'),
  ('soglia_ore_coda', 6, 'Ore oltre le quali un messaggio in coda è bloccato')
ON CONFLICT DO NOTHING;
INSERT INTO public.cron_secrets (name) VALUES ('agente-guardiano') ON CONFLICT DO NOTHING;