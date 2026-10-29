CREATE TABLE public.content_library (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  prodotto TEXT NOT NULL,
  argomento TEXT NOT NULL,
  linkedin_post TEXT,
  x_thread JSONB,
  email_outreach TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.content_calendar (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  content_library_id BIGINT REFERENCES public.content_library(id) ON DELETE CASCADE,
  piattaforma TEXT NOT NULL CHECK (piattaforma IN ('linkedin','x')),
  testo_finale TEXT NOT NULL,
  data_pubblicazione TIMESTAMPTZ NOT NULL DEFAULT now(),
  stato TEXT NOT NULL DEFAULT 'pianificato',
  pubblicato_il TIMESTAMPTZ
);
CREATE INDEX idx_calendar_stato ON public.content_calendar(stato, data_pubblicazione);
GRANT SELECT ON public.content_library TO authenticated;
GRANT SELECT ON public.content_calendar TO authenticated;
GRANT ALL ON public.content_library TO service_role;
GRANT ALL ON public.content_calendar TO service_role;
ALTER TABLE public.content_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_calendar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff legge libreria" ON public.content_library FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
CREATE POLICY "Staff legge calendario" ON public.content_calendar FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));