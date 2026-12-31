import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { vendorSecurityChecks, type SecurityProduct } from "@/lib/vendorSecurity";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShieldCheck, AlertTriangle, CircleCheck, CircleX, Loader2 } from "lucide-react";

export default function VendorSecurityChecks({ products, loading, onEdit, onCompliance, onPayments }: {
  products: { id: string; name: string; status: string }[]; loading: boolean;
  onEdit: (id: string) => void; onCompliance: () => void; onPayments: () => void;
}) {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState("");
  const [run, setRun] = useState(0);
  const [help, setHelp] = useState(false);
  // A saved product edit invalidates the displayed snapshot, not just its timestamp.
  useEffect(() => { setRun(0); }, [products]);
  const drafts = products.filter(p => p.status !== "published");
  const selected = drafts.some(p => p.id === selectedId);
  const result = useQuery({
    queryKey: ["vendor-security", user?.id, selectedId, run],
    enabled: !!user && selected && run > 0,
    retry: false, refetchOnWindowFocus: false, staleTime: Infinity, gcTime: 0,
    queryFn: async () => {
      if (!user) throw new Error("Accedi nuovamente per eseguire i controlli.");
      const [product, blocks, mfa, payments] = await Promise.all([
        supabase.from("products").select("id,name,description,category,price,platform,delivery_type,billing_model,billing_interval,activation_url,activation_instructions,file_url,file_scan_status")
          .eq("id", selectedId).eq("vendor_id", user.id).single(),
        supabase.from("blocked_accounts").select("id").eq("user_id", user.id).eq("is_active", true).limit(1),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.functions.invoke("vendor-onboarding?action=status"),
      ]);
      if (product.error || blocks.error || mfa.error || payments.error || payments.data?.error || !product.data || !mfa.data ||
        typeof payments.data?.onboarding_complete !== "boolean" || typeof payments.data?.has_account !== "boolean") {
        throw new Error("Non è stato possibile verificare tutti i dati. Nessun esito viene confermato: riprova i controlli.");
      }
      return { name: product.data.name, checkedAt: new Date().toLocaleString("it-IT"),
        checks: vendorSecurityChecks(product.data as SecurityProduct, {
          blocked: !!blocks.data?.length, aal2: mfa.data.currentLevel === "aal2",
          paymentsReady: payments.data.has_account && payments.data.onboarding_complete,
        }) };
    },
  });
  const data = selected && run > 0 && !result.isFetching && !result.isError ? result.data : undefined;
  const blocked = data?.checks.filter(c => c.status === "Bloccato").length ?? 0;
  const warnings = data?.checks.filter(c => c.status === "Attenzione").length ?? 0;
  return <div className="space-y-6">
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
      <CardHeader>
        <ShieldCheck className="mb-2 h-9 w-9 text-primary" aria-hidden="true" />
        <CardTitle className="text-2xl">Controlli di sicurezza pre-pubblicazione</CardTitle>
        <CardDescription>Verifica una tua bozza, correggi le voci segnalate e prepara il prodotto per la revisione dello staff. Nessun controllo pubblica il prodotto.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? <p role="status">Caricamento delle bozze…</p> : !drafts.length ? <p>Nessuna bozza da controllare. Crea un prodotto o salva le modifiche in bozza dalla scheda Prodotti.</p> : <div className="max-w-lg space-y-2">
          <Label htmlFor="security-product">Bozza da controllare</Label>
          <Select value={selectedId} onValueChange={id => { setSelectedId(id); setRun(0); }}>
            <SelectTrigger id="security-product"><SelectValue placeholder="Seleziona un prodotto" /></SelectTrigger>
            <SelectContent>{drafts.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={!selected || loading || result.isFetching} onClick={() => setRun(n => n + 1)}>
            {result.isFetching ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Controlli in corso…</> : <><ShieldCheck className="mr-2 h-4 w-4" />Esegui i controlli</>}
          </Button>
          <Button variant="outline" aria-expanded={help} aria-controls="security-help" onClick={() => setHelp(v => !v)}>Scopri come funziona</Button>
        </div>
        {help && <div id="security-help" className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
          Leggiamo i dati salvati del prodotto, la sessione, gli eventuali blocchi e la configurazione Stripe. Non carichiamo file, non lanciamo nuove scansioni antivirus e non visitiamo collegamenti esterni. Gli esiti valgono per il momento del controllo: ripetili dopo ogni modifica. Piano e conformità richiedono ancora la verifica dello staff.
        </div>}
      </CardContent>
    </Card>
    {result.isError && run > 0 && selected && <p role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">{result.error.message}</p>}
    {data && <section aria-label="Esiti dei controlli" className="space-y-4">
      <div role="status" className="rounded-lg border p-4">
        <p className="font-semibold">{data.name}: {blocked ? `${blocked} ${blocked === 1 ? "voce bloccata" : "voci bloccate"}` : "Controlli tecnici completati"} · {warnings} da verificare</p>
        <p className="mt-1 text-xs text-muted-foreground">Dati riletti il {data.checkedAt}. Non è un’autorizzazione alla pubblicazione.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">{data.checks.map(check => {
        const Icon = check.status === "Superato" ? CircleCheck : check.status === "Bloccato" ? CircleX : AlertTriangle;
        return <Card key={check.id}><CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base"><Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{check.title}</CardTitle>
            <Badge variant={check.status === "Bloccato" ? "destructive" : check.status === "Superato" ? "secondary" : "outline"}>{check.status}</Badge>
          </div>
        </CardHeader><CardContent><p className="text-sm text-muted-foreground">{check.detail}</p>
          {["details", "delivery", "file"].includes(check.id) && check.status !== "Superato" && <Button variant="outline" size="sm" className="mt-3" onClick={() => onEdit(selectedId)}>Modifica prodotto</Button>}
          {check.id === "payments" && check.status !== "Superato" && <Button variant="outline" size="sm" className="mt-3" onClick={onPayments}>Apri Guadagni</Button>}
          {check.id === "compliance" && <Button variant="outline" size="sm" className="mt-3" onClick={onCompliance}>Apri Conformità AI</Button>}
        </CardContent></Card>;
      })}</div>
    </section>}
  </div>;
}