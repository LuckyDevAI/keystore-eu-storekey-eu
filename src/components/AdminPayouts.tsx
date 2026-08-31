import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Euro } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface AdminOrder {
  id: string;
  vendor_id: string;
  amount: number;
  commission: number;
  net_amount: number | null;
  status: string;
  payout_status: string;
  created_at: string;
  products?: { name: string } | null;
}

export default function AdminPayouts() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase
      .from("orders")
      .select("id, vendor_id, amount, commission, net_amount, status, payout_status, created_at, products(name)")
      .eq("status", "completed")
      .order("created_at", { ascending: false });
    setOrders((data as AdminOrder[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const markPaid = async (id: string) => {
    setSaving(id);
    const { error } = await supabase
      .from("orders")
      .update({ payout_status: "paid_manually", payout_completed_at: new Date().toISOString() })
      .eq("id", id);
    setSaving(null);
    if (error) {
      toast.error("Impossibile aggiornare la liquidazione");
      return;
    }
    toast.success("Ordine segnato come liquidato");
    load();
  };

  const fmt = (n: number) => `€ ${n.toFixed(2)}`;
  const netOf = (o: AdminOrder) => Number(o.net_amount ?? Number(o.amount) - Number(o.commission));

  const totalCommission = orders.reduce((s, o) => s + Number(o.commission), 0);
  const owedOrders = orders.filter((o) => o.payout_status === "owed" || o.payout_status === "pending");
  const totalOwed = owedOrders.reduce((s, o) => s + netOf(o), 0);
  const autoTransferred = orders
    .filter((o) => o.payout_status === "auto_transferred")
    .reduce((s, o) => s + netOf(o), 0);

  const owedByVendor = Object.entries(
    owedOrders.reduce<Record<string, number>>((acc, o) => {
      acc[o.vendor_id] = (acc[o.vendor_id] || 0) + netOf(o);
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Commissioni Store</CardDescription>
            <CardTitle className="text-2xl tabular-nums flex items-center gap-1">
              <Euro className="h-5 w-5" />
              {totalCommission.toFixed(2)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{orders.length} ordini completati</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Trasferito da Stripe</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{fmt(autoTransferred)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Split automatico Connect</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Da liquidare ai venditori</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{fmt(totalOwed)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{owedByVendor.length} venditori</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Saldi da liquidare per venditore</CardTitle>
        </CardHeader>
        <CardContent>
          {owedByVendor.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Nessun saldo pendente.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Venditore</TableHead>
                  <TableHead className="text-right">Importo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {owedByVendor.map(([vendorId, total]) => (
                  <TableRow key={vendorId}>
                    <TableCell className="font-mono text-xs">{vendorId.slice(0, 8)}…</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ordini completati</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Caricamento...</p>
          ) : orders.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Nessun ordine.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Prodotto</TableHead>
                  <TableHead className="text-right">Commissione</TableHead>
                  <TableHead className="text-right">Netto venditore</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="whitespace-nowrap">
                      {new Date(o.created_at).toLocaleDateString("it-IT")}
                    </TableCell>
                    <TableCell>{o.products?.name ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(Number(o.commission))}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(netOf(o))}</TableCell>
                    <TableCell>
                      {o.payout_status === "auto_transferred" ? (
                        <Badge>Trasferito da Stripe</Badge>
                      ) : o.payout_status === "paid_manually" ? (
                        <Badge variant="outline">Liquidato</Badge>
                      ) : (
                        <Badge variant="secondary">Da liquidare</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {(o.payout_status === "owed" || o.payout_status === "pending") && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={saving === o.id}
                          onClick={() => markPaid(o.id)}
                        >
                          Segna liquidato
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
