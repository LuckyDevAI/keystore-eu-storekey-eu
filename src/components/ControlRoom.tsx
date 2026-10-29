import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, ShieldCheck, Zap } from "lucide-react";

type Sev = "ok" | "warn" | "critical";
type Check = { nome: string; severita: Sev; dettaglio: string; dati?: Record<string, unknown> };
type Run = { id: number; severita: Sev; checks: Check[]; riassunto: string | null; azione_prioritaria: string | null; created_at: string };

const NOMI: Record<string, string> = { uptime: "Uptime agenti", code_bloccate: "Code bloccate", cron_digest: "Report delle 8:00", chiave_qwen: "Chiave Qwen", budget: "Budget mensile" };
const DOT: Record<Sev, string> = { ok: "bg-primary", warn: "bg-accent", critical: "bg-destructive" };
const LABEL: Record<Sev, string> = { ok: "Tutto ok", warn: "Attenzione", critical: "Critico" };
const BADGE: Record<Sev, "default" | "secondary" | "destructive"> = { ok: "default", warn: "secondary", critical: "destructive" };

export default function ControlRoom() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(false);
  const load = async () => {
    const { data } = await supabase.from("guardian_checks").select("*").order("created_at", { ascending: false }).limit(15);
    setRuns((data ?? []) as unknown as Run[]);
  };
  useEffect(() => { load(); }, []);

  const run = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("agente-guardiano", { body: {} });
    setLoading(false);
    if (error || data?.error) return toast.error(data?.error ?? "Controllo non riuscito");
    toast.success("Controllo completato");
    load();
  };

  const last = runs[0];
  const budget = last?.checks.find((c) => c.nome === "budget")?.dati as { percentuale?: number; spesa_eur?: number; budget_eur?: number } | undefined;
  const perc = budget?.percentuale ?? 0;
  const barCls = perc < 70 ? "bg-primary" : perc <= 100 ? "bg-accent" : "bg-destructive";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-2xl font-bold">Control Room</h2>
          {last && <Badge variant={BADGE[last.severita]}>{LABEL[last.severita]}</Badge>}
        </div>
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}Esegui Check Ora
        </Button>
      </div>

      {!last ? <p className="text-sm text-muted-foreground">Nessun controllo ancora eseguito.</p> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {last.checks.map((c) => (
              <Card key={c.nome}><CardContent className="space-y-2 p-4">
                <div className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${DOT[c.severita]}`} />
                  <span className="text-sm font-semibold">{NOMI[c.nome] ?? c.nome}</span></div>
                <p className="font-mono text-xs text-muted-foreground">{c.dettaglio}</p>
              </CardContent></Card>
            ))}
          </div>
          {budget && (
            <Card><CardContent className="space-y-2 p-4">
              <div className="flex justify-between text-sm"><span>Budget del mese</span>
                <span className="font-mono">{budget.spesa_eur?.toFixed(2)} € / {budget.budget_eur} € ({perc}%)</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full ${barCls}`} style={{ width: `${Math.min(perc, 100)}%` }} /></div>
            </CardContent></Card>
          )}
          <Card className="border-primary/40 bg-primary/5"><CardHeader><CardTitle className="text-base">Riassunto del Guardiano</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm leading-relaxed">{last.riassunto}</p>
              <div className="flex gap-2 rounded-md border border-accent/40 bg-accent/10 p-3 text-sm"><Zap className="h-4 w-4 shrink-0 text-accent" />
                <span><strong>Azione prioritaria:</strong> {last.azione_prioritaria}</span></div>
            </CardContent></Card>
        </>
      )}

      {runs.length > 0 && (
        <Card><CardHeader><CardTitle className="text-base">Storico controlli</CardTitle></CardHeader>
          <CardContent className="space-y-2">{runs.map((r) => (
            <div key={r.id} className="flex items-center gap-3 border-b border-border pb-2 text-sm last:border-0">
              <span className={`h-2 w-2 rounded-full ${DOT[r.severita]}`} />
              <span className="font-mono text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("it-IT")}</span>
              <span className="truncate">{r.riassunto}</span>
            </div>))}
          </CardContent></Card>
      )}
    </div>
  );
}
