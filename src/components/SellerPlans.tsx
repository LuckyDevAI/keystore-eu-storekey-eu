import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SELLER_PLANS, monthlyEquivalent } from "@/lib/sellerPlans";
import { NO_REFUND_DELETION_IT } from "@/lib/consent";
import { Link } from "react-router-dom";

const fmt = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

export default function SellerPlans() {
  const plans = [
    { ...SELLER_PLANS.standard, desc: "Vendi app, giochi, licenze e SaaS a pagamento. Commissione del 10% sulle vendite.", hint: "Meno di un cappuccino al mese" },
    { ...SELLER_PLANS.free_apps, desc: "Tutto lo Standard, più la pubblicazione di app o SaaS gratuiti (anche uno solo).", hint: "Copre archiviazione, download e controlli antivirus" },
  ];
  return (
    <div className="mt-6 space-y-3">
      <h2 className="text-lg font-semibold">Piano venditore annuale</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((p) => (
          <Card key={p.code}>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">{p.label} <Badge variant="secondary">Attivazione online in arrivo</Badge></CardTitle>
              <CardDescription>{p.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{fmt(p.priceEur)} <span className="text-sm font-normal text-muted-foreground">/ anno</span></p>
              <p className="text-xs text-muted-foreground">≈ {fmt(monthlyEquivalent(p.priceEur))} al mese · {p.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Rinnovo automatico annuale, disattivabile in ogni momento. {NO_REFUND_DELETION_IT}{" "}
        <Link to="/termini" className="underline">Termini</Link> · <Link to="/privacy" className="underline">Privacy</Link>
      </p>
    </div>
  );
}
