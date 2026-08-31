import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Euro, AlertCircle, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  HOLDING_DAYS,
  isEligible,
  isUnsettled,
  nextPayoutDate,
  paidAtOf,
  fmtDate,
} from "@/lib/payout";

interface VendorOrder {
  id: string;
  amount: number;
  commission: number;
  net_amount: number | null;
  commission_rate: number;
  status: string;
  payout_status: string;
  created_at: string;
  paid_at: string | null;
  products?: { name: string } | null;
}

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
        .select("id, amount, commission, net_amount, commission_rate, status, payout_status, created_at, paid_at, products(name)")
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

  // Prossima liquidazione: la data più vicina tra gli ordini non ancora liquidati
  const unsettled = paid.filter(isUnsettled);
  const nextPayout = unsettled.length
    ? unsettled
        .map((o) => nextPayoutDate(o))
        .sort((a, b) => a.getTime() - b.getTime())[0]
    : null;

  const fmt = (n: number) => `€ ${n.toFixed(2)}`;

  const payoutLabel = (o: VendorOrder) => {
    if (o.payout_status === "auto_transferred") return { label: "Trasferito da Stripe", variant: "default" as const };
    if (o.payout_status === "paid_manually") return { label: "Liquidato dallo Store", variant: "outline" as const };
    if (isEligible(o)) return { label: "Liquidabile ora", variant: "secondary" as const };
    return { label: `Liquidabile il ${fmtDate(nextPayoutDate(o))}`, variant: "outline" as const };
  };

  return (
    <div className="space-y-6">
      {!onboardingComplete && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Attiva i pagamenti automatici</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              Senza account Stripe collegato incassiamo noi per te: il tuo netto resta registrato come
              &ldquo;da liquidare&rdquo; e viene pagato con il ciclo mensile (a fine mese, dopo {HOLDING_DAYS}{" "}
              giorni dal pagamento). Completa l'onboarding per ricevere ogni vendita direttamente sul tuo conto.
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
            {nextPayout ? (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <CalendarClock className="h-3.5 w-3.5" />
                Prossimo pagamento: {fmtDate(nextPayout)}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {onboardingComplete ? "Trasferimento automatico attivo" : "Nessun saldo in attesa"}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Vendite</CardTitle>
          <CardDescription>
            Policy di pagamento: ciclo mensile a fine mese, con {HOLDING_DAYS} giorni di attesa dal pagamento
            (protezione da rimborsi e controversie).
          </CardDescription>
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
                  const badge = payoutLabel(o);
                  return (
                    <TableRow key={o.id}>
                      <TableCell className="whitespace-nowrap">
                        {paidAtOf(o).toLocaleDateString("it-IT")}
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
