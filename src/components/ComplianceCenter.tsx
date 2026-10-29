import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Copy, Loader2, Scale } from "lucide-react";

type Problema = { codice: string; gravita: string; descrizione: string; suggerimento: string };
type Review = { id: number; tipo: string; prodotto: string | null; contenuto: string; verdetto: string; punteggio: number | null; problemi: Problema[]; bozza_risposta: string | null; created_at: string };

const TIPI: Record<string, string> = { listing: "Scheda prodotto", marketing: "Marketing", privacy_request: "Richiesta GDPR" };
const VERD: Record<string, { label: string; cls: string }> = {
  approvato: { label: "Approvato", cls: "bg-primary text-primary-foreground" },
  da_rivedere: { label: "Da rivedere", cls: "bg-secondary text-secondary-foreground" },
  respinto: { label: "Respinto", cls: "bg-destructive text-destructive-foreground" },
};

export default function ComplianceCenter() {
  const [tipo, setTipo] = useState("listing");
  const [prodotto, setProdotto] = useState("");
  const [contenuto, setContenuto] = useState("");
  const [loading, setLoading] = useState(false);
  const [ultima, setUltima] = useState<Review | null>(null);
  const [storico, setStorico] = useState<Review[]>([]);
  const [filtro, setFiltro] = useState("tutti");

  const carica = async () => {
    const { data } = await supabase.from("compliance_reviews").select("*").order("created_at", { ascending: false }).limit(20);
    setStorico((data ?? []) as unknown as Review[]);
  };
  useEffect(() => { carica(); }, []);

  const analizza = async () => {
    if (contenuto.trim().length < 10) return toast.error("Inserisci almeno 10 caratteri");
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("agente-compliance", { body: { tipo, prodotto, contenuto } });
    setLoading(false);
    if (error || !data?.revisione) return toast.error(data?.error ?? "Analisi non riuscita, riprova");
    setUltima(data.revisione);
    toast.success(`Verdetto: ${VERD[data.revisione.verdetto]?.label}`);
    carica();
  };

  const lista = storico.filter((r) => filtro === "tutti" || r.verdetto === filtro || r.tipo === filtro);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Scale className="h-5 w-5" />Compliance Center</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(TIPI).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Prodotto (facoltativo)" value={prodotto} onChange={(e) => setProdotto(e.target.value)} maxLength={120} />
          </div>
          <Textarea rows={6} placeholder="Incolla qui il testo da controllare…" value={contenuto} onChange={(e) => setContenuto(e.target.value)} maxLength={8000} />
          <Button onClick={analizza} disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Analizza conformità</Button>
        </CardContent>
      </Card>

      {ultima && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Verdetto</CardTitle>
            <div className="flex items-center gap-2"><Badge className={VERD[ultima.verdetto]?.cls}>{VERD[ultima.verdetto]?.label}</Badge><span className="text-sm text-muted-foreground">{ultima.punteggio}/100</span></div>
          </CardHeader>
          <CardContent className="space-y-3">
            {ultima.problemi.length === 0 ? <p className="text-sm text-muted-foreground">Nessun problema rilevato.</p> : ultima.problemi.map((p, i) => (
              <div key={i} className="rounded-md border p-3 text-sm">
                <div className="mb-1 flex gap-2"><Badge variant={p.gravita === "critica" ? "destructive" : "outline"}>{p.gravita}</Badge><span className="font-medium">{p.codice}</span></div>
                <p>{p.descrizione}</p>{p.suggerimento && <p className="mt-1 text-muted-foreground">→ {p.suggerimento}</p>}
              </div>
            ))}
            {ultima.bozza_risposta && (
              <div className="rounded-md bg-muted p-3">
                <div className="mb-2 flex items-center justify-between"><span className="text-sm font-medium">Bozza risposta GDPR</span>
                  <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(ultima.bozza_risposta!); toast.success("Copiata"); }}><Copy className="mr-1 h-3.5 w-3.5" />Copia</Button></div>
                <p className="whitespace-pre-wrap text-sm">{ultima.bozza_risposta}</p>
                <p className="mt-2 text-xs text-muted-foreground">Bozza di supporto, non è un parere legale.</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Ultime 20 revisioni</CardTitle>
          <Select value={filtro} onValueChange={setFiltro}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tutti">Tutte</SelectItem>
              {Object.entries(VERD).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              {Object.entries(TIPI).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="space-y-2">
          {lista.length === 0 ? <p className="text-sm text-muted-foreground">Nessuna revisione.</p> : lista.map((r) => (
            <button key={r.id} onClick={() => setUltima(r)} className="flex w-full items-center justify-between gap-3 rounded-md border p-2 text-left text-sm hover:bg-muted">
              <span className="truncate"><span className="font-medium">{TIPI[r.tipo]}</span>{r.prodotto ? ` · ${r.prodotto}` : ""} — {r.contenuto.slice(0, 80)}</span>
              <span className="flex shrink-0 items-center gap-2"><Badge className={VERD[r.verdetto]?.cls}>{VERD[r.verdetto]?.label}</Badge><span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("it-IT")}</span></span>
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
