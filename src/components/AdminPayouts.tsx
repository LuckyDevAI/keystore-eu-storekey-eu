import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Euro, Clock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  HOLDING_DAYS,
  isEligible,
  isUnsettled,
  maturityDate,
  nextPayoutDate,
  paidAtOf,
  fmtDate,
  unsettledStatuses,
} from "@/lib/payout";

interface AdminOrder {
  id: string;
  vendor_id: string;
  amount: number;
  commission: number;
  net_amount: number | null;
  status: string;
  payout_status: string;
  created_at: string;
  paid_at: string | null;
  products?: { name: string } | null;
}

export default function AdminPayouts() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase
      .from("orders")
      .select("id, vendor_id, amount, commission, net_amount, status, payout_status, created_at, paid_at, products(name)")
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
      return false;
    }
    toast.success("Ordine segnato come liquidato");
    load();
    return true;
  };

  const fmt = (n: number) => `€ ${n.toFixed(2)}`;
  const netOf = (o: AdminOrder) => Number(o.net_amount ?? Number(o.amount) - Number(o.commission));

  const totalCommission = orders.reduce((s, o) => s + Number(o.commission), 0);
  const unsettled = orders.filter(isUnsettled);
  const payable = unsettled.filter((o) => isEligible(o));
  const waiting = unsettled.filter((o) => !isEligible(o));
  const totalPayable = payable.reduce((s, o) => s + netOf(o), 0);
  const totalWaiting = waiting.reduce((s, o) => s + netOf(o), 0);
  const autoTransferred = orders
    .filter((o) => o.payout_status === "auto_transferred")
    .reduce((s, o) => s + netOf(o), 0);

  const payableByVendor = Object.entries(
    payable.reduce<Record<string, number>>((acc, o) => {
      acc[o.vendor_id] = (acc[o.vendor_id] || 0) + netOf(o);
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
            <CardDescription>Liquidabili ora</CardDescription>
            <CardTitle className="text-2xl tabular-nums text-primary">{fmt(totalPayable)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Maturati oltre {HOLDING_DAYS} giorni</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>In attesa di maturazione</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{fmt(totalWaiting)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{waiting.length} ordini in holding</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            Liquidabili ora
          </CardTitle>
          <CardDescription>
            Policy: ciclo mensile (fine mese) con {HOLDING_DAYS} giorni di attesa dal pagamento. Marchia
            liquidati solo gli ordini sotto.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {payableByVendor.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Nessun saldo liquidabile al momento.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Venditore</TableHead>
                  <TableHead className="text-right">Importo</TableHead>
                  <TableHead className="text-right">Ordini</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {payableByVendor.map(([vendorId, total]) => {
                  const count = payable.filter((o) => o.vendor_id === vendorId).length;
                  return (
                    <TableRow key={vendorId}>
                      <TableCell className="font-mono text-xs">{vendorId.slice(0, 8)}…</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{fmt(total)}</TableCell>
                      <TableCell className="text-right tabular-nums">{count}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          disabled={saving !== null}
                          onClick={async () => {
                            setSaving(vendorId);
                            const ids = payable
                              .filter((x) => x.vendor_id === vendorId)
                              .map((x) => x.id);
                            const { error } = await supabase
                              .from("orders")
                              .update({
                                payout_status: "paid_manually",
                                payout_completed_at: new Date().toISOString(),
                              })
                              .in("id", ids);
                            setSaving(null);
                            if (error) {
                              toast.error("Impossibile completare la liquidazione");
                              return;
                            }
                            toast.success(`Liquidazione venditore ${vendorId.slice(0, 8)}… completata`);
                            load();
                          }}
                        >
                          Segna liquidato
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5" />
            In attesa di maturazione
          </CardTitle>
        </CardHeader>
        <CardContent>
          {waiting.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Nessun ordine in attesa.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data pagamento</TableHead>
                  <TableHead>Prodotto</TableHead>
                  <TableHead className="text-right">Netto venditore</TableHead>
                  <TableHead>Liquidabile dal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {waiting.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="whitespace-nowrap">
                      {paidAtOf(o).toLocaleDateString("it-IT")}
                    </TableCell>
                    <TableCell>{o.products?.name ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(netOf(o))}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {fmtDate(nextPayoutDate(o))}{" "}
                      <span className="text-xs text-muted-foreground">
                        (matura il {fmtDate(maturityDate(o))})
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tutti gli ordini completati</CardTitle>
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
                {orders.map((o) => {
                  const unsettledO = unsettledStatuses.includes(o.payout_status);
                  const eligible = isEligible(o);
                  return (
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
                        ) : eligible ? (
                          <Badge variant="secondary">Liquidabile</Badge>
                        ) : (
                          <Badge variant="outline">In holding</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {unsettledO && eligible && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={saving !== null}
                            onClick={() => markPaid(o.id)}
                          >
                            Segna liquidato
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
