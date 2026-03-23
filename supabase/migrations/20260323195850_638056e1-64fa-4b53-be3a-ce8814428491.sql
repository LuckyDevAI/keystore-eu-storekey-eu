
-- Add Stripe Connect fields to profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS stripe_account_id text,
  ADD COLUMN IF NOT EXISTS stripe_onboarding_complete boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS commission_rate numeric NOT NULL DEFAULT 0.10;

-- Add stripe_session_id and stripe_payment_intent_id to orders
ALTER TABLE public.orders 
  ADD COLUMN IF NOT EXISTS stripe_session_id text,
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text,
  ADD COLUMN IF NOT EXISTS license_key_delivered text;

-- Allow authenticated users to INSERT orders (needed for checkout edge function via service role)
CREATE POLICY "Service can insert orders" ON public.orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = buyer_id);
