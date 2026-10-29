import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Linkedin, Loader2, Twitter } from "lucide-react";

type Item = { id: number; prodotto: string; argomento: string; linkedin_post: string | null };
type Post = { id: number; piattaforma: string; testo_finale: string; pubblicato_il: string | null; stato: string };
const NAMES: Record<string, string> = { storekey: "StoreKey.eu", mailcripty: "MailCripty", gemellodigitale: "Gemello AGI" };

export default function SocialPublisher() {
  const [items, setItems] = useState<Item[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const [l, c] = await Promise.all([
      supabase.from("content_library").select("id,prodotto,argomento,linkedin_post").order("id"),
      supabase.from("content_calendar").select("id,piattaforma,testo_finale,pubblicato_il,stato").order("pubblicato_il", { ascending: false }).limit(50),
    ]);
    setItems((l.data as Item[]) ?? []);
    setPosts((c.data as Post[]) ?? []);
  };

  useEffect(() => {
    supabase.functions.invoke("agente-publisher", { body: { azione: "init" } }).finally(load);
  }, []);

  const publish = async (id: number, piattaforma: "linkedin" | "x") => {
    setBusy(`${id}-${piattaforma}`);
    const { data, error } = await supabase.functions.invoke("agente-publisher", { body: { content_id: id, piattaforma } });
    setBusy(null);
    if (error || data?.error) return toast.error(data?.error ?? "Pubblicazione non riuscita");
    toast.success("Pubblicato!");
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Social Publisher</h2>
        <p className="text-sm text-muted-foreground">L'Agente Publisher ottimizza il testo e lo salva nel calendario. L'invio reale ai social non è ancora collegato.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((it) => (
          <Card key={it.id} className="transition-colors hover:border-primary/50">
            <CardHeader className="space-y-2">
              <Badge variant="secondary" className="w-fit">{NAMES[it.prodotto] ?? it.prodotto}</Badge>
              <CardTitle className="text-base">{it.argomento}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="line-clamp-4 text-sm text-muted-foreground">{it.linkedin_post}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={!!busy} onClick={() => publish(it.id, "linkedin")}>
                  {busy === `${it.id}-linkedin` ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Linkedin className="mr-1 h-4 w-4" />}LinkedIn
                </Button>
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => publish(it.id, "x")}>
                  {busy === `${it.id}-x` ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Twitter className="mr-1 h-4 w-4" />}X
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Calendario pubblicazioni</CardTitle></CardHeader>
        <CardContent>
          {posts.length === 0 ? <p className="text-sm text-muted-foreground">Nessun post ancora.</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>Piattaforma</TableHead><TableHead>Data</TableHead><TableHead>Testo</TableHead></TableRow></TableHeader>
              <TableBody>{posts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.piattaforma === "x" ? "X" : "LinkedIn"}</TableCell>
                  <TableCell className="whitespace-nowrap">{p.pubblicato_il ? new Date(p.pubblicato_il).toLocaleString("it-IT") : "—"}</TableCell>
                  <TableCell className="text-sm" title={p.testo_finale}>{p.testo_finale.length > 80 ? p.testo_finale.slice(0, 80) + "…" : p.testo_finale}</TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
