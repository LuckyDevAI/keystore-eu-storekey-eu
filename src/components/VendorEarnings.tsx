import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Euro, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface VendorOrder {
  id: string;
  amount: number;
  commission: number;
  net_amount: number | null;
  commission_rate: number;
  status: string;
  payout_status: string;
  created_at: string;
  products?: { name: string } | null;
}

const payoutLabels: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  auto_transferred: { label: "Trasferito da Stripe", variant: "default" },
  owed: { label: "Da liquidare", variant: "secondary" },
  paid_manually: { label: "Liquidato dallo Store", variant: "outline" },
  pending: { label: "In attesa", variant: "outline" },
};

interface Props {
  onboardingComplete: boolean;
  onStartOnboarding: () => void;
  onboardingLoading?: boolean;
}

export default function VendorEarnings({ onboardingComplete, onStartOnboarding, onboardingLoading }: Props) {
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("orders")
        .select("id, amount, commission, net_amount, commission_rate, status, payout_status, created_at, products(name)")
        .order("created_at", { ascending: false });
      setOrders((data as VendorOrder[]) || []);
      setLoading(false);
    })();
  }, []);

  const paid = orders.filter((o) => o.status === "completed");
  const gross = paid.reduce((s, o) => s + Number(o.amount), 0);
  const commission = paid.reduce((s, o) => s + Number(o.commission), 0);
  const net = paid.reduce((s, o) => s + Number(o.net_amount ?? Number(o.amount) - Number(o.commission)), 0);
  const transferred = paid
    .filter((o) => o.payout_status === "auto_transferred" || o.payout_status === "paid_manually")
    .reduce((s, o) => s + Number(o.net_amount ?? 0), 0);
  const owed = net - transferred;

  const fmt = (n: number) => `€ ${n.toFixed(2)}`;

  return (
    <div className="space-y-6">
      {!onboardingComplete && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Attiva i pagamenti automatici</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              Senza account Stripe collegato incassiamo noi per te: il tuo netto resta registrato come
              &ldquo;da liquidare&rdquo;. Completa l&apos;onboarding per ricevere ogni vendita direttamente
              sul tuo conto.
            </p>
            <Button size="sm" onClick={onStartOnboarding} disabled={onboardingLoading}>
              {onboardingLoading ? "Apertura..." : "Collega Stripe"}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Incassato lordo</CardDescription>
            <CardTitle className="text-2xl tabular-nums flex items-center gap-1">
              <Euro className="h-5 w-5" />
              {gross.toFixed(2)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{paid.length} vendite completate</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Commissione Store</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{fmt(commission)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">10% per vendita</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Netto venditore</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{fmt(net)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{fmt(transferred)} già ricevuti</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Da liquidare</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{fmt(owed)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {onboardingComplete ? "Trasferimento automatico attivo" : "Stripe non collegato"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Vendite</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Caricamento...</p>
          ) : orders.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Nessuna vendita registrata.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Prodotto</TableHead>
                  <TableHead className="text-right">Lordo</TableHead>
                  <TableHead className="text-right">Commissione</TableHead>
                  <TableHead className="text-right">Netto</TableHead>
                  <TableHead>Pagamento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => {
                  const badge = payoutLabels[o.payout_status] ?? payoutLabels.pending;
                  return (
                    <TableRow key={o.id}>
                      <TableCell className="whitespace-nowrap">
                        {new Date(o.created_at).toLocaleDateString("it-IT")}
                      </TableCell>
                      <TableCell>{o.products?.name ?? "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmt(Number(o.amount))}</TableCell>
                      <TableCell className="text-right tabular-nums">-{fmt(Number(o.commission))}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {fmt(Number(o.net_amount ?? Number(o.amount) - Number(o.commission)))}
                      </TableCell>
                      <TableCell>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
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
