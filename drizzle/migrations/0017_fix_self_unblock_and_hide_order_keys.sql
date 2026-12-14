CREATE OR REPLACE FUNCTION public.prevent_self_unblock()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' AND OLD.user_id = auth.uid() THEN
    RAISE EXCEPTION 'Non puoi modificare il blocco del tuo account';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;

REVOKE SELECT ON public.orders FROM anon, authenticated;
GRANT SELECT (id, product_id, buyer_id, vendor_id, amount, commission, status, created_at, stripe_session_id, stripe_payment_intent_id, net_amount, commission_rate, payout_status, stripe_transfer_id, payout_completed_at, paid_at, stripe_invoice_id, subscription_id, billing_period_start, billing_period_end) ON public.orders TO authenticated;