CREATE TABLE public.onboarding_steps (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  prodotto text NOT NULL,
  step_numero int NOT NULL,
  obiettivo text NOT NULL,
  prompt_ai text NOT NULL,
  attivo boolean NOT NULL DEFAULT true,
  UNIQUE (prodotto, step_numero)
);
CREATE TABLE public.users_onboarding (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_email text NOT NULL,
  prodotto text NOT NULL,
  step_corrente int NOT NULL DEFAULT 1,
  stato text NOT NULL DEFAULT 'in_corso',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_email, prodotto)
);
CREATE TABLE public.outbox_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_email text NOT NULL,
  prodotto text NOT NULL,
  step_numero int,
  oggetto text,
  corpo_messaggio text,
  stato text NOT NULL DEFAULT 'pronto',
  creato_il timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_outbox_stato ON public.outbox_messages(stato);

GRANT SELECT ON public.onboarding_steps TO authenticated;
GRANT SELECT ON public.users_onboarding TO authenticated;
GRANT SELECT, UPDATE ON public.outbox_messages TO authenticated;
GRANT ALL ON public.onboarding_steps, public.users_onboarding, public.outbox_messages TO service_role;

ALTER TABLE public.onboarding_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_onboarding ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbox_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff legge step" ON public.onboarding_steps FOR SELECT TO authenticated
 USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
CREATE POLICY "Staff legge tracciamento" ON public.users_onboarding FOR SELECT TO authenticated
 USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
CREATE POLICY "Staff legge outbox" ON public.outbox_messages FOR SELECT TO authenticated
 USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'));
CREATE POLICY "Staff aggiorna outbox" ON public.outbox_messages FOR UPDATE TO authenticated
 USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager'))
 WITH CHECK (stato IN ('pronto','inviato','errore'));