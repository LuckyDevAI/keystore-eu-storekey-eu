import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, Linkedin, Loader2, Mail, Megaphone, Twitter } from "lucide-react";
import { toast } from "sonner";

type Assets = { linkedin: string; thread: string[]; email: string };
const labels = [
  { k: "linkedin", label: "Post LinkedIn", Icon: Linkedin },
  { k: "thread", label: "Thread X / Twitter", Icon: Twitter },
  { k: "email", label: "Email Outreach", Icon: Mail },
] as const;
const asText = (a: Assets, k: keyof Assets) => (k === "thread" ? a.thread.map((t, i) => `${i + 1}/3 ${t}`).join("\n\n") : a[k]);

export default function MarketingAgent() {
  const [topic, setTopic] = useState("");
  const [product, setProduct] = useState("mailcripty");
  const [loading, setLoading] = useState(false);
  const [assets, setAssets] = useState<Assets | null>(null);

  const generate = async () => {
    setLoading(true);
    setAssets(null);
    const { data, error } = await supabase.functions.invoke("agente-marketing", { body: { topic, product } });
    setLoading(false);
    if (error || data?.error) {
      let msg = data?.error;
      try { msg = msg ?? (await (error as any)?.context?.json())?.error; } catch { /* ignore */ }
      toast.error(msg ?? "Generazione non riuscita");
      return;
    }
    setAssets(data);
  };

  return (
    <div className="notranslate space-y-4" translate="no">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="h-5 w-5 text-primary" />Agente Marketing</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Scrivi l'argomento: l'agente crea 3 testi usando solo le informazioni confermate dei prodotti.</p>
          <Select value={product} onValueChange={setProduct}>
            <SelectTrigger className="w-full sm:w-64"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="storekey">StoreKey.eu</SelectItem>
              <SelectItem value="mailcripty">MailCripty</SelectItem>
              <SelectItem value="gemellodigitale">Gemello 3AI</SelectItem>
              <SelectItem value="tutti">Tutti i prodotti</SelectItem>
            </SelectContent>
          </Select>
          <Textarea value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={500} placeholder="Es. Sconto primo anno MailCripty" />
          <Button onClick={generate} disabled={loading || topic.trim().length < 3}>
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />L'agente sta scrivendo...</> : "Genera LinkedIn, X ed email"}
          </Button>
        </CardContent>
      </Card>
      {assets && (
        <div className="grid gap-4 lg:grid-cols-3">
          {labels.map(({ k, label, Icon }) => (
            <Card key={k} className="animate-fade-in">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base"><Icon className="h-4 w-4 text-primary" />{label}</CardTitle>
                <Button size="icon" variant="ghost" aria-label={`Copia ${label}`} onClick={() => { navigator.clipboard.writeText(asText(assets, k)); toast.success("Copiato"); }}><Copy className="h-4 w-4" /></Button>
              </CardHeader>
              <CardContent>{k === "thread"
                ? <ul className="list-disc space-y-2 pl-4 text-sm">{assets.thread.map((t, i) => <li key={i} className="whitespace-pre-wrap">{t}</li>)}</ul>
                : <p className="whitespace-pre-wrap text-sm">{assets[k]}</p>}</CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
