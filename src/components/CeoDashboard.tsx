import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Loader2, Sparkles, TrendingUp } from "lucide-react";

type Digest = { sintesi: string; trend: string[]; alert: string[]; azioni: string[] };
type Report = { id: number; periodo_giorni: number; digest: Digest; created_at: string };

const List = ({ items, icon: Icon, cls }: { items: string[]; icon: typeof TrendingUp; cls: string }) =>
  items.length ? (
    <ul className="space-y-2">{items.map((t, i) => (
      <li key={i} className="flex gap-2 text-sm"><Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cls}`} />{t}</li>
    ))}</ul>
  ) : <p className="text-sm text-muted-foreground">Nessuna voce.</p>;

function DigestView({ d }: { d: Digest }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="md:col-span-2 border-primary/40 bg-primary/5">
        <CardHeader><CardTitle className="text-base">Sintesi</CardTitle></CardHeader>
        <CardContent><p className="text-sm leading-relaxed">{d.sintesi}</p></CardContent>
      </Card>
      <Card><CardHeader><CardTitle className="text-base">Trend</CardTitle></CardHeader>
        <CardContent><List items={d.trend} icon={TrendingUp} cls="text-primary" /></CardContent></Card>
      <Card className="border-destructive/40"><CardHeader><CardTitle className="text-base">Alert</CardTitle></CardHeader>
        <CardContent><List items={d.alert} icon={AlertTriangle} cls="text-destructive" /></CardContent></Card>
      <Card className="md:col-span-2"><CardHeader><CardTitle className="text-base">Azioni consigliate</CardTitle></CardHeader>
        <CardContent><List items={d.azioni} icon={CheckCircle2} cls="text-accent" /></CardContent></Card>
    </div>
  );
}

export default function CeoDashboard() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  const load = async () => {
    const { data } = await supabase.from("reports_digest").select("id,periodo_giorni,digest,created_at").order("created_at", { ascending: false }).limit(20);
    setReports((data ?? []) as unknown as Report[]);
  };
  useEffect(() => { load(); }, []);

  const generate = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("agente-analista", { body: { giorni: 7 } });
    setLoading(false);
    if (error || data?.error) { toast.error(data?.error ?? "Generazione non riuscita. Riprova."); return; }
    toast.success("Report executive pronto");
    load();
  };

  const latest = reports[0];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">CEO Dashboard — Agente Analista</h2>
          <p className="text-sm text-muted-foreground">Digest degli ultimi 7 giorni basato sui dati reali.</p>
        </div>
        <Button onClick={generate} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          Genera Report Executive
        </Button>
      </div>
      {latest ? <DigestView d={latest.digest} /> : <p className="text-sm text-muted-foreground">Nessun report ancora. Premi il pulsante per generarne uno.</p>}
      {reports.length > 1 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Storico report</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {reports.slice(1).map((r) => (
              <div key={r.id} className="rounded-md border p-3">
                <button className="w-full text-left text-sm font-medium" onClick={() => setOpenId(openId === r.id ? null : r.id)}>
                  {new Date(r.created_at).toLocaleString("it-IT")} · {r.periodo_giorni} giorni
                </button>
                {openId === r.id && <div className="mt-3"><DigestView d={r.digest} /></div>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
