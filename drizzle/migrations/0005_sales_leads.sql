CREATE TABLE public.sales_leads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 thread_id uuid NOT NULL,
 product text NOT NULL,
 cta_label text NOT NULL,
 pitch text NOT NULL,
 status text NOT NULL DEFAULT 'mostrato',
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.sales_leads TO authenticated;
GRANT ALL ON public.sales_leads TO service_role;
ALTER TABLE public.sales_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read leads" ON public.sales_leads FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
CREATE POLICY "Staff update leads" ON public.sales_leads FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager')) WITH CHECK (status IN ('mostrato','contattato','convertito','perso'));