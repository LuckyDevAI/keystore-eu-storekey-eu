// Policy di liquidazione venditori (StoreKey)
// - Ciclo mensile: i pagamenti avvengono a fine mese
// - Holding period: un ordine è liquidabile solo dopo 14 giorni dal pagamento
// - Lo stato "liquidabile" è DERIVATO da paid_at (nessun job schedulato necessario)

export const HOLDING_DAYS = 14;

export interface PayoutOrderLike {
  paid_at: string | null;
  created_at: string;
  payout_status: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Data effettiva di pagamento dell'ordine (fallback su created_at). */
export const paidAtOf = (o: PayoutOrderLike): Date =>
  new Date(o.paid_at ?? o.created_at);

/** Data in cui l'ordine matura il periodo di attesa di 14 giorni. */
export const maturityDate = (o: PayoutOrderLike): Date =>
  new Date(paidAtOf(o).getTime() + HOLDING_DAYS * DAY_MS);

/**
 * Prossima data di liquidazione per l'ordine: il primo fine mese
 * successivo alla maturazione dei 14 giorni (o quello corrente, se
 * i 14 giorni sono già maturati).
 */
export const nextPayoutDate = (o: PayoutOrderLike, now = new Date()): Date => {
  const matured = maturityDate(o);
  // Fine mese corrente (ultimo istante del mese)
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  if (matured <= endOfMonth) return endOfMonth;
  // Matura dopo fine mese → ciclo del mese successivo
  return new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59);
};

/** true se l'ordine è già liquidabile secondo la policy (14gg + ciclo mensile). */
export const isEligible = (o: PayoutOrderLike, now = new Date()): boolean =>
  nextPayoutDate(o, now).getTime() <= now.getTime();

/** Ordini con pagamento ricevuto ma non ancora liquidati (owed/pending). */
export const unsettledStatuses = ["owed", "pending"];

export const isUnsettled = (o: PayoutOrderLike): boolean =>
  unsettledStatuses.includes(o.payout_status);

export const fmtDate = (d: Date) => d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
