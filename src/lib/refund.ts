/**
 * Fonte unica della politica di rimborso.
 * Cambiare SOLO qui: il valore si propaga a home, Termini,
 * Pagamenti sicuri, Supporto, Chi siamo e meta description.
 */
export const REFUND_WINDOW = "1 mese + 14 giorni";

/** Frase pronta per l'uso nei testi: "entro 1 mese + 14 giorni dall'acquisto". */
export const REFUND_WINDOW_CLAUSE = `entro ${REFUND_WINDOW} dall'acquisto`;

/**
 * Rinuncia al recesso legale per la consegna digitale immediata
 * (art. 59, lett. o, Dir. 2011/83/UE). La garanzia volontaria StoreKey
 * (REFUND_WINDOW) resta valida indipendentemente dalla rinuncia.
 */
export const DIGITAL_WAIVER_LABEL =
  "Accetto espressamente la consegna digitale immediata e riconosco che, una volta iniziata la consegna, decade il diritto di recesso legale di 14 giorni (art. 59, lett. o, Dir. 2011/83/UE). Resta comunque valida la garanzia di rimborso volontaria StoreKey.";

export const DIGITAL_WAIVER_ERROR =
  "Per completare l'acquisto devi accettare la consegna immediata e la rinuncia al diritto di recesso.";

export const DIGITAL_WAIVER_TERMS_NOTE = `Al momento dell'acquisto ti viene chiesto di accettare la consegna digitale immediata: da quel momento decade il diritto di recesso legale di 14 giorni previsto per i contenuti digitali (art. 59, lett. o, Direttiva 2011/83/UE). Indipendentemente dalla rinuncia, StoreKey mantiene la propria garanzia volontaria: puoi chiedere il rimborso ${REFUND_WINDOW_CLAUSE} se il prodotto non funziona o non corrisponde alla descrizione.`;
