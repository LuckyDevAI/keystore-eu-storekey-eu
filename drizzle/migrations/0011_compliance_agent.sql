CREATE TABLE public.compliance_checklist (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codice TEXT NOT NULL UNIQUE,
  ambito TEXT NOT NULL,
  regola TEXT NOT NULL,
  gravita TEXT NOT NULL DEFAULT 'media' CHECK (gravita IN ('bassa','media','critica')),
  attiva BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.compliance_checklist TO authenticated;
GRANT ALL ON public.compliance_checklist TO service_role;
ALTER TABLE public.compliance_checklist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff gestisce regole compliance" ON public.compliance_checklist FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));

CREATE TABLE public.compliance_reviews (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('listing','marketing','privacy_request')),
  prodotto TEXT,
  contenuto TEXT NOT NULL,
  verdetto TEXT NOT NULL CHECK (verdetto IN ('approvato','da_rivedere','respinto')),
  punteggio INT,
  problemi JSONB NOT NULL DEFAULT '[]'::jsonb,
  bozza_risposta TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX compliance_reviews_created_idx ON public.compliance_reviews (created_at DESC);
GRANT SELECT ON public.compliance_reviews TO authenticated;
GRANT ALL ON public.compliance_reviews TO service_role;
ALTER TABLE public.compliance_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff legge revisioni compliance" ON public.compliance_reviews FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));