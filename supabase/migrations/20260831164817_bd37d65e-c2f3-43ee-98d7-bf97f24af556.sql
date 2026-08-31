-- Categorie del marketplace (idea dallo script utente, integrata nello schema esistente)
CREATE TABLE public.categories (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  icon_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories readable by everyone"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Categorie esistenti usate dal codice
INSERT INTO public.categories (name, slug) VALUES
  ('App', 'app'),
  ('Giochi', 'game'),
  ('Licenze', 'license'),
  ('Abbonamenti', 'subscription');

-- Collegamento prodotti -> categorie
ALTER TABLE public.products
  ADD COLUMN category_id uuid REFERENCES public.categories(id);

UPDATE public.products p
SET category_id = c.id
FROM public.categories c
WHERE c.slug = p.category;

CREATE INDEX products_category_id_idx ON public.products (category_id);