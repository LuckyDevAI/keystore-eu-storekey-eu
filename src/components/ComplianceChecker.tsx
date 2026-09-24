import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, ShieldCheck, ShieldAlert, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

type Result = {
  risk_level: "basso" | "medio" | "alto" | "vietato";
  summary: string;
  risks: { area: string; severity: "basso" | "medio" | "alto"; detail: string }[];
  checks: { title: string; how: string }[];
  allowed_on_storekey: boolean;
};

const levelVariant = (l: string) =>
  l === "basso" ? "secondary" : l === "medio" ? "outline" : "destructive";

export default function ComplianceChecker() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [origin, setOrigin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [done, setDone] = useState<Record<number, boolean>>({});

  const run = async () => {
    setError(null);
    if (name.trim().length < 2 || description.trim().length < 20 || origin.trim().length < 5) {
      setError("Compila nome, descrizione (almeno 20 caratteri) e origine del prodotto.");
      return;
    }
    setLoading(true);
    setResult(null);
    setDone({});
    const { data, error } = await supabase.functions.invoke("compliance-check", {
      body: { name, category, description, origin },
    });
    setLoading(false);
    if (error || data?.error) {
      let msg = data?.error as string | undefined;
      if (!msg && error && "context" in error) {
        try { msg = (await (error as { context: Response }).context.json()).error; } catch { /* noop */ }
      }
      setError(msg ?? "Errore durante la valutazione");
      return;
    }
    setResult(data.result);
    toast.success("Valutazione completata");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Verifica conformità con AI</CardTitle>
          <CardDescription>Descrivi il prodotto e da dove proviene: ricevi una valutazione dei rischi normativi e l'elenco delle verifiche da fare prima di pubblicarlo.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5"><Label>Nome prodotto</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={150} placeholder="Es. Microsoft Office 2021 Pro" /></div>
          <div className="space-y-1.5"><Label>Categoria (facoltativa)</Label><Input value={category} onChange={(e) => setCategory(e.target.value)} maxLength={50} placeholder="Es. licenze" /></div>
          <div className="space-y-1.5"><Label>Descrizione</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={5} placeholder="Cosa riceve l'acquirente, durata, piattaforme, aree geografiche…" /></div>
          <div className="space-y-1.5"><Label>Origine del prodotto</Label><Textarea value={origin} onChange={(e) => setOrigin(e.target.value)} maxLength={2000} rows={3} placeholder="Es. distributore autorizzato XY con contratto di rivendita, oppure sviluppato da me" /></div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button onClick={run} disabled={loading} className="w-full">
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Analisi in corso…</> : "Valuta i rischi"}
          </Button>
          <p className="text-xs text-muted-foreground">Valutazione indicativa generata con AI, non sostituisce una consulenza legale. L'approvazione finale resta allo staff di StoreKey.eu.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Risultato</CardTitle></CardHeader>
        <CardContent>
          {!result && !loading && <p className="text-sm text-muted-foreground">Il risultato apparirà qui.</p>}
          {loading && <p className="text-sm text-muted-foreground">Sto analizzando il prodotto…</p>}
          {result && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">Rischio:</span>
                <Badge variant={levelVariant(result.risk_level)} className="uppercase">{result.risk_level}</Badge>
                {result.allowed_on_storekey
                  ? <Badge variant="secondary"><ShieldCheck className="mr-1 h-3 w-3" />Pubblicabile dopo le verifiche</Badge>
                  : <Badge variant="destructive"><ShieldAlert className="mr-1 h-3 w-3" />Non ammesso su StoreKey</Badge>}
              </div>
              <p className="text-sm">{result.summary}</p>
              {result.risks.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Rischi individuati</h4>
                  {result.risks.map((r, i) => (
                    <div key={i} className="rounded-md border p-3">
                      <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-muted-foreground" /><span className="text-sm font-medium">{r.area}</span><Badge variant={levelVariant(r.severity)} className="ml-auto text-xs">{r.severity}</Badge></div>
                      <p className="mt-1 text-sm text-muted-foreground">{r.detail}</p>
                    </div>
                  ))}
                </div>
              )}
              {result.checks.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Verifiche necessarie ({Object.values(done).filter(Boolean).length}/{result.checks.length})</h4>
                  {result.checks.map((c, i) => (
                    <label key={i} className="flex cursor-pointer gap-3 rounded-md border p-3">
                      <Checkbox checked={!!done[i]} onCheckedChange={(v) => setDone((d) => ({ ...d, [i]: !!v }))} className="mt-0.5" />
                      <div><p className="text-sm font-medium">{c.title}</p><p className="text-sm text-muted-foreground">{c.how}</p></div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
