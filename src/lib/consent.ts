/** Versione corrente di Termini, Privacy e clausola di non rimborso. Aumentarla obbliga tutti a riaccettare. */
export const TERMS_VERSION = "1.0";

export const NO_REFUND_DELETION_IT =
  "La cancellazione volontaria dell'account comporta l'eliminazione immediata e irreversibile dei dati e dell'accesso, e NON dà diritto ad alcun rimborso, totale o parziale, per il periodo di abbonamento residuo già pagato.";
export const NO_REFUND_DELETION_EN =
  "Voluntarily deleting your account immediately and irreversibly removes your data and access, and does NOT entitle you to any refund, full or partial, for the remaining subscription period already paid.";

export type ConsentProfile = {
  terms_accepted_at: string | null;
  no_refund_policy_accepted_at: string | null;
  terms_version: string | null;
} | null;

/** True quando l'utente deve ancora accettare la versione corrente. */
export function needsConsent(p: ConsentProfile, version = TERMS_VERSION): boolean {
  return !p || !p.terms_accepted_at || !p.no_refund_policy_accepted_at || p.terms_version !== version;
}
