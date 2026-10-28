import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Rocket, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Outbox = { id: number; user_email: string; prodotto: string; step_numero: number | null; oggetto: string | null; corpo_messaggio: string | null };
const PRODUCTS = [
  { value: "storekey", label: "StoreKey.eu" },
  { value: "mailcripty", label: "MailCripty" },
  { value: "gemellodigitale", label: "Gemello AGI" },
];
const label = (v: string) => PRODUCTS.find((p) => p.value === v)?.label ?? v;

export default function OnboardingManager() {
  const [email, setEmail] = useState("");
  const [product, setProduct] = useState("storekey");
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<Outbox[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<number | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("outbox_messages")
      .select("id,user_email,prodotto,step_numero,oggetto,corpo_messaggio")
      .eq("stato", "pronto").order("creato_il", { ascending: false });
    if (error) toast.error("Impossibile caricare la coda messaggi");
    setRows((data as Outbox[]) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const start = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return toast.error("Inserisci un'email valida");
    setRunning(true);
    const { data, error } = await supabase.functions.invoke("agente-onboarding", { body: { user_email: email.trim(), prodotto: product } });
    setRunning(false);
    if (error || data?.error) {
      let msg = data?.error;
      try { msg = msg ?? (await (error as { context?: Response }).context?.json())?.error; } catch { /* ignore */ }
      return toast.error(msg ?? "Avvio onboarding non riuscito");
    }
    if (data?.completato) toast.success(data.messaggio);
    else toast.success(`Step ${data.step_inviato} messo in coda`, { description: data.oggetto });
    load();
  };

  const markSent = async (id: number) => {
    setSending(id);
    const { error } = await supabase.from("outbox_messages").update({ stato: "inviato" }).eq("id", id);
    setSending(null);
    if (error) return toast.error("Aggiornamento non riuscito");
    toast.success("Messaggio segnato come inviato");
    setRows((r) => r.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Rocket className="h-5 w-5 text-primary" />Simulatore nuovo utente</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
          <Input type="email" placeholder="Email utente" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} />
          <Select value={product} onValueChange={setProduct}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{PRODUCTS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
          </Select>
          <Button onClick={start} disabled={running}>
            {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Rocket className="mr-2 h-4 w-4" />}Avvia Onboarding
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Coda messaggi pronti ({rows.length})</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nessun messaggio in coda.</p>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Email</TableHead><TableHead>Prodotto</TableHead><TableHead>Step</TableHead>
                <TableHead>Oggetto</TableHead><TableHead>Anteprima</TableHead><TableHead />
              </TableRow></TableHeader>
              <TableBody>{rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs">{r.user_email}</TableCell>
                  <TableCell>{label(r.prodotto)}</TableCell>
                  <TableCell>{r.step_numero}</TableCell>
                  <TableCell className="font-medium">{r.oggetto}</TableCell>
                  <TableCell className="max-w-sm whitespace-pre-line text-xs text-muted-foreground">{r.corpo_messaggio}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="secondary" onClick={() => markSent(r.id)} disabled={sending === r.id}>
                      <Send className="mr-1 h-3.5 w-3.5" />Invia & Segna Completato
                    </Button>
                  </TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
