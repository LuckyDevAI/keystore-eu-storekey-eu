-- Data di completamento del pagamento, base per il calcolo dell'idoneità alla liquidazione
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;

-- Backfill: gli ordini già completati usano created_at come data di pagamento
UPDATE public.orders SET paid_at = created_at WHERE paid_at IS NULL AND status = 'completed';

-- Indice per filtrare rapidamente gli ordini da liquidare
CREATE INDEX IF NOT EXISTS orders_payout_status_paid_at_idx ON public.orders (payout_status, paid_at);

COMMENT ON COLUMN public.orders.paid_at IS 'Data di completamento del pagamento; la liquidabilità matura 14 giorni dopo';