CREATE TABLE public.reports_digest (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  periodo_giorni INT NOT NULL,
  metriche JSONB NOT NULL,
  digest JSONB NOT NULL,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reports_data ON public.reports_digest(created_at DESC);
GRANT SELECT ON public.reports_digest TO authenticated;
GRANT ALL ON public.reports_digest TO service_role;
ALTER TABLE public.reports_digest ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read reports" ON public.reports_digest FOR SELECT TO authenticated
USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));