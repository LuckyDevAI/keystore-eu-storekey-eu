import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Copy, Download, Heart, History, KeyRound, LogOut, RotateCcw, Search, ShieldCheck, Smartphone, User as UserIcon } from "lucide-react";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useShopping } from "@/hooks/useShopping";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MfaSetup from "@/components/MfaSetup";
import DeleteAccountCard from "@/components/DeleteAccountCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { billingSuffix } from "@/lib/billing";

type OrderRow = {
  id: string; amount: number; status: string; created_at: string; product_id: string;
  subscription_id: string | null; products: { name: string } | null;
};

const STATUS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  completed: { label: "Pagato", variant: "default" },
  pending: { label: "In attesa", variant: "secondary" },
  refunded: { label: "Rimborsato", variant: "outline" },
  partially_refunded: { label: "Rimborso parziale", variant: "outline" },
  disputed: { label: "Contestato", variant: "destructive" },
  chargeback_lost: { label: "Stornato", variant: "destructive" },
};

const restoreSchema = z.object({
  order_id: z.string().trim().uuid("Il codice ordine non è valido"),
  email: z.string().trim().email("Inserisci un'email valida"),
  password: z.string().min(1, "Inserisci la password dell'account originale").max(200),
});

const PROVIDER_LABEL: Record<string, string> = { google: "Google", apple: "Apple", azure: "Microsoft", email: "Email" };

export default function AccountPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const shopping = useShopping();

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const wishProducts = shopping.favorites;
  const [displayName, setDisplayName] = useState("");
  const [restore, setRestore] = useState({ order_id: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);

  const loadOrders = async () => {
    if (!user) return;
    const { data } = await supabase.from("orders")
      .select("id, amount, status, created_at, product_id, subscription_id, products(name)")
      .eq("buyer_id", user.id).order("created_at", { ascending: false });
    setOrders((data as any) ?? []);
  };

  useEffect(() => {
    if (!user) return;
    loadOrders();
    supabase.from("profiles").select("display_name").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setDisplayName(data?.display_name ?? ""));
  }, [user]);


  const filteredOrders = useMemo(() => orders.filter((o) =>
    (statusFilter === "all" || o.status === statusFilter) &&
    (!query || (o.products?.name ?? "").toLowerCase().includes(query.toLowerCase()) || o.id.startsWith(query.toLowerCase()))
  ), [orders, statusFilter, query]);

  const requestRefund = async (o: OrderRow) => {
    if (!user?.email) return;
    const { error } = await supabase.from("support_tickets").insert({
      user_id: user.id, contact_email: user.email, category: "rimborso", order_id: o.id,
      subject: `Richiesta rimborso ordine ${o.id.slice(0, 8)}`,
      message: `Chiedo il rimborso dell'ordine ${o.id} (${o.products?.name ?? "prodotto"}).`,
    });
    if (error) return toast.error("Invio non riuscito. Riprova tra poco.");
    toast.success("Richiesta di rimborso inviata: la trovi nella pagina Supporto.");
  };

  const doRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = restoreSchema.safeParse(restore);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("restore-order", { body: parsed.data });
    setBusy(false);
    const msg = (data as any)?.error ?? (error ? await (error as any).context?.json?.().then((j: any) => j?.error).catch(() => null) : null);
    if (error || (data as any)?.error) return toast.error(msg ?? "Ripristino non riuscito");
    toast.success("Acquisto ripristinato: lo trovi in Le mie licenze.");
    setRestore({ order_id: "", email: "", password: "" });
    loadOrders();
  };

  const saveProfile = async () => {
    if (!user) return;
    const name = displayName.trim().slice(0, 80);
    const { error } = await supabase.from("profiles").update({ display_name: name }).eq("user_id", user.id);
    if (error) return toast.error("Salvataggio non riuscito");
    toast.success("Profilo aggiornato");
  };

  const exportData = async () => {
    if (!user) return;
    const [profile, ords, lic, tickets, wish] = await Promise.all([
      supabase.from("profiles").select("display_name, created_at").eq("user_id", user.id),
      supabase.from("orders").select("id, product_id, amount, status, created_at, paid_at").eq("buyer_id", user.id),
      supabase.from("licenses").select("id, product_id, license_type, status, activated_at, expires_at, created_at").eq("buyer_id", user.id),
      supabase.from("support_tickets").select("id, category, subject, status, created_at").eq("user_id", user.id),
      supabase.from("wishlist_items").select("product_id, created_at").eq("user_id", user.id),
    ]);
    const blob = new Blob([JSON.stringify({
      exported_at: new Date().toISOString(), account: { id: user.id, email: user.email, created_at: user.created_at },
      profile: profile.data, orders: ords.data, licenses: lic.data, support_tickets: tickets.data, wishlist: wish.data,
    }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "storekey-miei-dati.json"; a.click();
    URL.revokeObjectURL(a.href);
  };

  const providers = [...new Set((user?.identities ?? []).map((i) => i.provider))];

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Area cliente | StoreKey.eu" description="Il tuo account StoreKey.eu: acquisti, lista desideri, ripristino e profilo." path="/account" noindex />
      <header className="border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Logo size="sm" linkTo="/" />
          <div className="flex items-center gap-2">
            <CartButton />
            <Button asChild variant="ghost" size="sm"><Link to="/store"><ArrowLeft className="mr-1 h-4 w-4" />Store</Link></Button>
            <Button variant="outline" size="sm" onClick={async () => { await signOut(); navigate("/"); }}>
              <LogOut className="mr-1 h-4 w-4" />Esci
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <h1 className="text-2xl font-bold">Ciao{displayName ? `, ${displayName}` : ""}</h1>
        <p className="text-sm text-muted-foreground mb-6">{user?.email}</p>

        <Card className="mb-6">
          <CardContent className="py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <KeyRound className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium text-sm">Libreria, chiavi e abbonamenti</p>
                <p className="text-xs text-muted-foreground">Download, ritiro chiavi, rinnovi e disdette</p>
              </div>
            </div>
            <Button asChild size="sm"><Link to="/my-licenses">Le mie licenze</Link></Button>
          </CardContent>
        </Card>

        <Tabs defaultValue="orders">
          <TabsList className="flex flex-wrap h-auto">
            <TabsTrigger value="orders"><History className="mr-1 h-4 w-4" />Acquisti</TabsTrigger>
            <TabsTrigger value="wishlist"><Heart className="mr-1 h-4 w-4" />Preferiti</TabsTrigger>
            <TabsTrigger value="restore"><RotateCcw className="mr-1 h-4 w-4" />Ripristina</TabsTrigger>
            <TabsTrigger value="profile"><UserIcon className="mr-1 h-4 w-4" />Profilo</TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Cerca prodotto o codice ordine" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  {Object.entries(STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {filteredOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground py-10 text-center">Nessun acquisto trovato.</p>
            ) : filteredOrders.map((o) => {
              const s = STATUS[o.status] ?? { label: o.status, variant: "secondary" as const };
              return (
                <Card key={o.id}>
                  <CardContent className="py-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{o.products?.name ?? "Prodotto"}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(o.created_at).toLocaleDateString("it-IT")} · €{Number(o.amount).toFixed(2)}
                        {o.subscription_id ? " · abbonamento" : ""}
                      </p>
                      <button className="text-xs text-muted-foreground font-mono inline-flex items-center gap-1 hover:text-foreground"
                        onClick={() => { navigator.clipboard.writeText(o.id); toast.success("Codice ordine copiato"); }}>
                        {o.id} <Copy className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={s.variant}>{s.label}</Badge>
                      {o.status === "completed" && (
                        <Button size="sm" variant="outline" onClick={() => requestRefund(o)}>Richiedi rimborso</Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="wishlist">
            {wishProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-10 text-center">
                La lista è vuota. Tocca il cuore sui prodotti dello <Link to="/store" className="text-primary underline">store</Link>.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {wishProducts.map((p) => (
                  <Card key={p.id}>
                    <CardContent className="py-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-sm">€{Number(p.price).toFixed(2)}<span className="text-xs">{billingSuffix(p)}</span></p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => shopping.moveToCart(p)}>+ Aggiungi al Carrello</Button>
                        <Button size="icon" variant="ghost" aria-label="Rimuovi" onClick={() => shopping.toggleFavorite(p)}>
                          <Heart className="h-4 w-4 fill-current text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="restore" className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Con codice ordine</CardTitle>
                <CardDescription>Hai comprato con un altro account StoreKey? Inserisci il codice ordine dalla ricevuta e l'email di quell'account.</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-3" onSubmit={doRestore}>
                  <Input placeholder="Codice ordine" value={restore.order_id} onChange={(e) => setRestore({ ...restore, order_id: e.target.value })} />
                  <Input type="email" placeholder="Email dell'account originale" value={restore.email} onChange={(e) => setRestore({ ...restore, email: e.target.value })} />
                  <Input type="password" autoComplete="off" placeholder="Password dell'account originale" value={restore.password} onChange={(e) => setRestore({ ...restore, password: e.target.value })} />
                  <Button className="w-full" disabled={busy}>{busy ? "Verifica..." : "Ripristina acquisto"}</Button>
                  <p className="text-xs text-muted-foreground">Massimo 5 tentativi ogni 10 minuti. Gli abbonamenti si trasferiscono solo tramite assistenza.</p>
                </form>
              </CardContent>
            </Card>
            <Card className="opacity-80">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Smartphone className="h-4 w-4" />Google Play e App Store <Badge variant="secondary">In arrivo</Badge></CardTitle>
                <CardDescription>Il ripristino degli acquisti fatti su Google Play o Apple App Store arriverà con le app StoreKey per smartphone.</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>

          <TabsContent value="profile" className="grid md:grid-cols-2 gap-4">
            <MfaSetup />
            <Card>
              <CardHeader><CardTitle className="text-base">Dati personali</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="Nome visualizzato" maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                <Input value={user?.email ?? ""} disabled />
                <Button onClick={saveProfile}>Salva</Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-4 w-4" />Sicurezza e privacy</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2">Accesso collegato</p>
                  <div className="flex flex-wrap gap-2">
                    {providers.length ? providers.map((p) => <Badge key={p} variant="secondary">{PROVIDER_LABEL[p] ?? p}</Badge>)
                      : <span className="text-xs text-muted-foreground">Nessuno</span>}
                  </div>
                </div>
                <Button variant="outline" onClick={exportData}><Download className="mr-1 h-4 w-4" />Scarica i miei dati (GDPR)</Button>
                <p className="text-xs text-muted-foreground">
                  Per cancellare l'account apri una richiesta nella pagina <Link to="/supporto" className="underline">Supporto</Link>.
                </p>
              </CardContent>
            </Card>
            <DeleteAccountCard />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
