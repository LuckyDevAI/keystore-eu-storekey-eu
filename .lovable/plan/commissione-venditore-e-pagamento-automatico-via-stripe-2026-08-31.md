# Commissione venditore e pagamento automatico via Stripe

## Obiettivo

Oggi l'ordine viene creato come "pending" e completato solo se arriva il webhook; il trasferimento al venditore avviene solo quando il venditore ha Stripe Connect attivo, altrimenti l'incasso resta nello Store senza traccia del dovuto.

Dopo questa modifica:
- Ogni ordine registra esplicitamente importo lordo, commissione Store (10%) e netto venditore.
- Se il venditore ha Stripe Connect completato: l'incasso viene diviso automaticamente da Stripe (commissione allo Store, netto al venditore) e l'ordine risulta "pagato al venditore".
- Se il venditore non ha Stripe: l'incasso va allo Store e l'ordine resta segnato come "da liquidare", visibile al venditore e all'admin.
- L'ordine non resta più bloccato su "pending" se il webhook tarda: la pagina di successo verifica il pagamento e completa l'ordine.

## Cosa cambia per gli utenti

**Venditore** — nuova sezione "Guadagni" nella sua dashboard: totale incassato, commissione trattenuta, netto, e quanto è stato trasferito automaticamente vs. quanto è "da liquidare" (con invito a completare l'onboarding Stripe per ricevere i pagamenti automatici).

**Admin** — nella dashboard admin: elenco dei venditori con saldo da liquidare e totale commissioni dello Store.

**Acquirente** — nessun cambiamento visibile, ma la licenza viene consegnata anche quando il webhook è lento.

## Dettagli tecnici

### Database (migrazione)
Su `orders`, nuove colonne:
- `net_amount numeric` (lordo - commissione)
- `commission_rate numeric not null default 0.10` (tasso storicizzato al momento dell'acquisto)
- `payout_status text not null default 'pending'` con valori: `auto_transferred` (split Stripe eseguito), `owed` (da liquidare dallo Store), `paid_manually`, `pending`
- `stripe_transfer_id text`, `payout_completed_at timestamptz`
Backfill dei record esistenti. Nuova policy `UPDATE` per admin su `orders` (oggi UPDATE è negato) così l'admin può segnare una liquidazione manuale come `paid_manually`.

### Edge function `create-checkout`
- Calcola e salva `commission`, `net_amount`, `commission_rate`.
- Con Connect completato: mantiene `application_fee_amount` + `transfer_data.destination`, imposta `payout_status = 'auto_transferred'` alla conferma del pagamento.
- Senza Connect: nessun `transfer_data`; l'ordine nasce con `payout_status = 'owed'`.

### Edge function `stripe-webhook`
- Su `checkout.session.completed`: aggiorna stato ordine, `stripe_transfer_id` (dal charge/transfer del payment intent), `payout_status` e `payout_completed_at`.
- Su dispute persa: riporta `payout_status` a `pending` per non conteggiare un netto non dovuto.

### Nuova edge function `verify-payment`
Chiamata dalla pagina `/checkout/success` con il `session_id`: rilegge la sessione da Stripe e, se pagata ma l'ordine è ancora `pending`, esegue la stessa logica di completamento (ordine + licenza + payout status) in modo idempotente.

### Frontend
- `src/pages/CheckoutSuccessPage.tsx`: invoca `verify-payment` prima di mostrare la licenza.
- `src/pages/VendorDashboard.tsx`: sezione "Guadagni" con i totali e l'avviso onboarding Stripe.
- `src/pages/AdminDashboard.tsx`: riepilogo commissioni e saldi da liquidare, con azione "segna come liquidato".

Nessuna modifica a prezzi, prodotti o SEO.
