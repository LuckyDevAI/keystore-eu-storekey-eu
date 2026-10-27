export function ownsThread(thread: { user_id: string } | null, userId: string) {
  return thread?.user_id === userId;
}

export function trustedKnowledge(rows: { verified: boolean; prodotto: string; argomento: string; contenuto: string }[]) {
  return rows.filter((row) => row.verified).map((row) => `${row.prodotto} / ${row.argomento}: ${row.contenuto}`).join("\n");
}

export function providerError(status?: number) {
  if (status === 401) return "Qwen non riconosce la chiave API: verifica account e regione su Alibaba Cloud.";
  if (status === 402) return "Credito Qwen insufficiente: controlla la fatturazione su Alibaba Cloud.";
  if (status === 403) return "Accesso Qwen negato: verifica le autorizzazioni del tuo account Alibaba Cloud.";
  if (status === 404) return "Il modello Qwen configurato non è disponibile per questo account.";
  if (status === 429) return "Limite Qwen raggiunto: riprova più tardi.";
  return "Qwen non ha completato la risposta. Riprova più tardi.";
}