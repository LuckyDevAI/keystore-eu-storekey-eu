import { SELLER_PLANS, requiredPlanFor } from "@/lib/sellerPlans";
import { productSchema } from "@/lib/validation";

export type SecurityProduct = {
  id: string; name: string; description: string | null; category: string;
  price: number; platform: string[] | null; delivery_type: string;
  billing_model: string; billing_interval: string | null;
  activation_url: string | null; activation_instructions: string | null;
  file_url: string | null; file_scan_status: string | null;
};
export type SecurityCheck = {
  id: string; title: string; status: "Superato" | "Attenzione" | "Bloccato"; detail: string;
};

/** Indicazioni di preparazione: non autorizzano pubblicazione o accessi. */
export function vendorSecurityChecks(product: SecurityProduct, account: {
  aal2: boolean; blocked: boolean; paymentsReady: boolean;
}): SecurityCheck[] {
  const checks: SecurityCheck[] = [];
  const add = (id: string, title: string, ok: boolean, detail: string) =>
    checks.push({ id, title, status: ok ? "Superato" : "Bloccato", detail });
  add("account", "Account venditore", !account.blocked, account.blocked
    ? "Account bloccato: contatta l’assistenza prima di procedere."
    : "Non risultano blocchi attivi sul tuo account.");
  add("mfa", "Verifica in due passaggi", account.aal2, account.aal2
    ? "La sessione corrente ha completato la doppia verifica."
    : "Completa la verifica con Authenticator e ripeti i controlli.");
  checks.push({ id: "payments", title: "Configurazione pagamenti",
    status: product.price === 0 ? "Attenzione" : account.paymentsReady ? "Superato" : "Bloccato",
    detail: product.price === 0 ? "Prodotto gratuito: non è previsto un incasso per questo articolo."
      : account.paymentsReady ? "Stripe conferma la configurazione del tuo conto venditore."
      : "Completa la configurazione Stripe dalla scheda Guadagni." });
  const plan = SELLER_PLANS[requiredPlanFor(product.price)];
  checks.push({ id: "plan", title: "Piano venditore", status: "Attenzione",
    detail: `Piano richiesto: ${plan.label} (${plan.priceEur.toLocaleString("it-IT", { minimumFractionDigits: 2 })} €/anno). L’attivazione online dei piani non è ancora collegata: lo staff deve verificare il piano. Nessun abbonamento attivo viene presunto.` });
  const parsed = productSchema.safeParse({ name: product.name, description: product.description ?? "",
    category: product.category, price: String(product.price), platforms: product.platform ?? [],
    deliveryType: product.delivery_type, billingModel: product.billing_model,
    billingInterval: product.billing_interval ?? "month", activationUrl: product.activation_url ?? "",
    activationInstructions: product.activation_instructions ?? "" });
  const fields = parsed.success ? [] : parsed.error.issues.filter(i =>
    ["name", "description", "category", "price", "platforms"].includes(String(i.path[0])));
  add("details", "Scheda prodotto", fields.length === 0 && !!product.description?.trim(),
    fields.length ? fields.map(i => i.message).join(". ") : !product.description?.trim()
      ? "Aggiungi una descrizione che spieghi cosa riceve l’acquirente."
      : "Nome, descrizione, prezzo, categoria e piattaforme sono compilati correttamente. La coerenza commerciale resta da valutare con Conformità AI e staff.");
  const deliveryErrors = parsed.success ? [] : parsed.error.issues.filter(i =>
    ["deliveryType", "billingModel", "billingInterval", "activationUrl", "activationInstructions"].includes(String(i.path[0])));
  const instructionsOk = product.delivery_type !== "saas" || !!product.activation_instructions?.trim();
  add("delivery", "Modalità di consegna", !deliveryErrors.length && instructionsOk,
    deliveryErrors.length ? deliveryErrors.map(i => i.message).join(". ") : !instructionsOk
      ? "Aggiungi le istruzioni di attivazione per l’acquirente."
      : product.delivery_type === "saas" ? "Collegamento HTTPS senza credenziali e istruzioni presenti. Il sito esterno non viene visitato o certificato."
      : "Consegna tramite file; verifica anche l’esito della scansione qui sotto.");
  const scan = product.file_scan_status;
  const dangerous = ["malware_detected", "blocked_incoherent"].includes(scan ?? "") || scan?.startsWith("blocked");
  checks.push({ id: "file", title: "File e scansione",
    status: dangerous ? "Bloccato" : product.delivery_type === "saas" ? "Superato"
      : !product.file_url ? "Bloccato" : scan === "clean" ? "Superato" : "Attenzione",
    detail: dangerous ? "File bloccato dalla scansione: non inviarlo alla pubblicazione. Consulta l’assistenza."
      : product.delivery_type === "saas" ? "Non è richiesto un file per la consegna SaaS."
      : !product.file_url ? "Carica il file del prodotto e attendi la scansione."
      : scan === "clean" ? "La scansione salvata risulta pulita. Non è una garanzia assoluta di sicurezza."
      : scan === "manual_review" ? "È necessaria la revisione manuale dello staff; il controllo dinamico non è certificato."
      : "Scansione assente, in corso o non riconosciuta: attendi un esito verificabile o chiedi allo staff." });
  checks.push({ id: "compliance", title: "Conformità e approvazione", status: "Attenzione",
    detail: "Apri Conformità AI per valutare testo e origine del prodotto. Questi controlli non certificano la conformità: l’approvazione finale spetta sempre allo staff." });
  return checks;
}