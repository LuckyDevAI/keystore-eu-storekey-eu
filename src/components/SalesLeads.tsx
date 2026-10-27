import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

type Lead = { id: string; product: string; cta_label: string; pitch: string; status: string; created_at: string };
const STATUSES = ["mostrato", "contattato", "convertito", "perso"];
const NAMES: Record<string, string> = { storekey: "StoreKey.eu", mailcripty: "MailCripty", gemello: "Gemello AGI" };

export default function SalesLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const load = () => supabase.from("sales_leads").select("*").order("created_at", { ascending: false }).limit(200)
    .then(({ data, error }) => error ? toast.error("Impossibile caricare la pipeline") : setLeads(data ?? []));
  useEffect(() => { load(); }, []);
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("sales_leads").update({ status }).eq("id", id);
    if (error) toast.error("Aggiornamento non riuscito"); else load();
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pipeline Vendite</CardTitle>
        <CardDescription>Ogni volta che l'Agente Capo mostra la card «Opportunità per te» viene registrata qui.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {leads.length === 0 && <p className="text-sm text-muted-foreground">Nessuna opportunità registrata finora.</p>}
        {leads.map((l) => (
          <div key={l.id} className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="text-sm font-semibold">{NAMES[l.product] ?? l.product} · {l.cta_label}</p>
              <p className="text-sm text-muted-foreground">{l.pitch}</p>
              <p className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString("it-IT")}</p>
            </div>
            <Select value={l.status} onValueChange={(v) => setStatus(l.id, v)}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
