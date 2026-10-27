import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AdminOrder } from "@/lib/admin-statistics";

type Profile = { user_id: string; display_name: string | null; created_at: string };
export function AdminDirectory({ kind, profiles, roles, orders, products }: {
  kind: "vendors" | "customers"; profiles: Profile[]; roles: { user_id: string; role: string }[];
  orders: AdminOrder[]; products: { vendor_id: string }[];
}) {
  const [search, setSearch] = useState("");
  const vendors = kind === "vendors";
  const entries = profiles.filter(profile => {
    const matches = vendors ? roles.some(role => role.user_id === profile.user_id && role.role === "vendor") :
      roles.some(role => role.user_id === profile.user_id && role.role === "user") || orders.some(order => order.buyer_id === profile.user_id);
    return matches && `${profile.display_name ?? ""} ${profile.user_id}`.toLowerCase().includes(search.toLowerCase());
  });
  return <section className="min-w-0 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2 className="text-xl font-semibold">{vendors ? "Venditori" : "Clienti"} <span className="text-muted-foreground">({entries.length})</span></h2>
      <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" aria-label={vendors ? "Cerca venditori" : "Cerca clienti"} placeholder="Cerca per nome o ID…" value={search} onChange={event => setSearch(event.target.value)} /></div>
    </div>
    <Table><TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Registrazione</TableHead><TableHead>{vendors ? "Prodotti" : "Acquisti completati"}</TableHead><TableHead className="text-right">{vendors ? "Vendite completate" : "Totale acquisti"}</TableHead></TableRow></TableHeader>
      <TableBody>{entries.map(profile => {
        const paid = orders.filter(order => order.status === "completed" && order.paid_at && (vendors ? order.vendor_id === profile.user_id : order.buyer_id === profile.user_id));
        return <TableRow key={profile.user_id}><TableCell><p className="font-medium break-words">{profile.display_name ?? "Senza nome"}</p><p className="text-xs text-muted-foreground">{profile.user_id.slice(0, 8)}</p></TableCell>
          <TableCell className="whitespace-nowrap">{new Date(profile.created_at).toLocaleDateString("it-IT")}</TableCell>
          <TableCell>{vendors ? products.filter(product => product.vendor_id === profile.user_id).length : paid.length}</TableCell>
          <TableCell className="text-right whitespace-nowrap">{paid.reduce((sum, order) => sum + Number(order.amount), 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}</TableCell></TableRow>;
      })}{entries.length === 0 && <TableRow><TableCell colSpan={4} className="py-12 text-center text-muted-foreground">{search ? "Nessun risultato" : vendors ? "Nessun venditore registrato" : "Nessun cliente registrato"}</TableCell></TableRow>}</TableBody>
    </Table>
  </section>;
}

const statuses: Record<string, string> = { completed: "Completato", pending: "In attesa", refunded: "Rimborsato", partially_refunded: "Rimborso parziale", disputed: "Contestato", chargeback_lost: "Storno", failed: "Non riuscito" };
const payouts: Record<string, string> = { owed: "Da liquidare", pending: "In attesa", paid_manually: "Liquidato", auto_transferred: "Trasferito" };
export function AdminPayments({ orders, profiles, products }: { orders: AdminOrder[]; profiles: Profile[]; products: { id: string; name: string }[] }) {
  const [filter, setFilter] = useState("all");
  const visible = orders.filter(order => filter === "all" || order.status === filter);
  const name = (id: string) => profiles.find(profile => profile.user_id === id)?.display_name ?? id.slice(0, 8);
  return <section className="min-w-0 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-semibold">Pagamenti ({visible.length})</h2>
      <Select value={filter} onValueChange={setFilter}><SelectTrigger aria-label="Stato pagamento" className="w-full sm:w-56"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem>{Object.entries(statuses).map(([key, value]) => <SelectItem key={key} value={key}>{value}</SelectItem>)}</SelectContent></Select>
    </div>
    <Table><TableHeader><TableRow><TableHead>Data</TableHead><TableHead>Prodotto</TableHead><TableHead>Cliente / Venditore</TableHead><TableHead className="text-right">Importo</TableHead><TableHead className="text-right">Commissione</TableHead><TableHead>Pagamento</TableHead><TableHead>Liquidazione</TableHead></TableRow></TableHeader>
      <TableBody>{visible.map(order => <TableRow key={order.id}><TableCell className="whitespace-nowrap">{new Date(order.paid_at ?? order.created_at).toLocaleDateString("it-IT")}<p className="text-xs text-muted-foreground">{order.id.slice(0, 8)}</p></TableCell><TableCell>{products.find(product => product.id === order.product_id)?.name ?? "Prodotto"}</TableCell>
        <TableCell>{name(order.buyer_id)}<p className="text-xs text-muted-foreground">{name(order.vendor_id)}</p></TableCell>
        <TableCell className="text-right whitespace-nowrap">{Number(order.amount).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}</TableCell><TableCell className="text-right whitespace-nowrap">{Number(order.commission).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}</TableCell>
        <TableCell>{statuses[order.status] ?? order.status}</TableCell><TableCell>{payouts[order.payout_status] ?? order.payout_status}</TableCell></TableRow>)}
        {visible.length === 0 && <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">Nessun pagamento presente</TableCell></TableRow>}
      </TableBody>
    </Table>
  </section>;
}