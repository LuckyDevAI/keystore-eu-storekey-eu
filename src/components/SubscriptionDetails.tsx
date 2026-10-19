import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ExternalLink, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { REFUND_WINDOW } from "@/lib/refund";

export default function SubscriptionDetails({ subscription }: { subscription: Tables<"subscriptions"> }) {
  const [busy, setBusy] = useState(false);
  const date = (value: string | null) => value ? new Date(value).toLocaleDateString("it-IT") : "Pagamento in attesa";
  const status: Record<string, string> = { active: "Attivo", canceled: "Terminato", past_due: "Pagamento da aggiornare", unpaid: "Pagamento non riuscito", incomplete: "Primo pagamento in attesa", incomplete_expired: "Pagamento iniziale scaduto" };
  const manage = async () => {
    const tab = window.open("about:blank", "_blank");
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("manage-subscription", { body: { subscription_id: subscription.id } });
      if (error || !data?.url) throw error ?? new Error(data?.error ?? "Gestione non disponibile");
      if (tab) { tab.opener = null; tab.location.href = data.url; }
      else window.location.href = data.url;
    } catch {
      tab?.close();
      toast.error("Gestione abbonamento non disponibile. Riprova o contatta il supporto.");
    } finally { setBusy(false); }
  };
  return <section className="space-y-3 border-t border-border pt-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="font-medium">{status[subscription.status] ?? subscription.status}</p>
      <Button size="sm" variant="outline" onClick={manage} disabled={busy}>
        {busy ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />} Gestisci abbonamento
      </Button>
    </div>
    <p>Periodo pagato: {date(subscription.current_period_start)} — {date(subscription.current_period_end)}</p>
    <p>{subscription.cancel_at_period_end ? `Rinnovo annullato. Accesso fino al ${date(subscription.current_period_end)}.` : subscription.status === "active" ? `Prossimo rinnovo: ${date(subscription.current_period_end)}` : "L'accesso non viene esteso senza un pagamento confermato."}</p>
    <p className="text-xs text-muted-foreground">La disdetta interrompe i rinnovi, non richiede un rimborso. Garanzia StoreKey: {REFUND_WINDOW}. <a className="underline" href="/supporto">Richiedi assistenza</a></p>
  </section>;
}