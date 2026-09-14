import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Key, Loader2, AlertCircle, Copy, Check } from "lucide-react";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function ClaimKeyPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [licenseKey, setLicenseKey] = useState<string | null>(null);
  const [productName, setProductName] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!token) {
      setState("error");
      setMessage("Link di ritiro incompleto.");
    }
  }, [token]);

  const claim = async () => {
    setState("loading");
    const { data, error } = await supabase.functions.invoke("claim-license-key", {
      body: { token },
    });
    if (error || !data?.license_key) {
      setState("error");
      setMessage(
        data?.error ??
          "Il link di ritiro non è valido, è scaduto oppure è già stato usato. Trovi comunque la chiave nelle tue licenze.",
      );
      return;
    }
    setLicenseKey(data.license_key);
    setProductName(data.product_name ?? null);
    setState("ok");
  };

  const copyKey = async () => {
    if (!licenseKey) return;
    await navigator.clipboard.writeText(licenseKey);
    setCopied(true);
    toast.success("Chiave copiata");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
      <Seo
        title="Ritira la tua chiave | StoreKey.eu"
        description="Ritiro sicuro della chiave di licenza acquistata su StoreKey.eu."
        path="/ritira"
        noindex
      />
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          {state === "loading" ? (
            <Loader2 className="h-14 w-14 text-primary mx-auto mb-3 animate-spin" />
          ) : state === "error" ? (
            <AlertCircle className="h-14 w-14 text-destructive mx-auto mb-3" />
          ) : (
            <Key className="h-14 w-14 text-primary mx-auto mb-3" />
          )}
          <CardTitle className="text-2xl">
            {state === "ok" ? "Chiave ritirata" : "Ritira la tua chiave"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {state === "idle" && (
            <>
              <p className="text-sm text-muted-foreground text-center">
                Questo link è valido una sola volta e scade 2 ore dopo l'acquisto.
                Conserva la chiave in un posto sicuro: resta sempre disponibile nelle
                tue licenze.
              </p>
              <Button className="w-full" onClick={claim} disabled={!token}>
                Mostra la chiave
              </Button>
            </>
          )}

          {state === "loading" && (
            <p className="text-sm text-muted-foreground text-center">
              Verifica del link di ritiro...
            </p>
          )}

          {state === "error" && (
            <p className="text-sm text-muted-foreground text-center">{message}</p>
          )}

          {state === "ok" && licenseKey && (
            <div className="rounded-md border bg-muted/50 p-4">
              {productName && (
                <p className="text-xs text-muted-foreground mb-1">{productName}</p>
              )}
              <code className="text-sm font-mono break-all">{licenseKey}</code>
              <Button variant="outline" size="sm" className="w-full mt-3" onClick={copyKey}>
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? "Copiata" : "Copia chiave"}
              </Button>
            </div>
          )}

          <Link to="/my-licenses" className="block">
            <Button variant={state === "ok" ? "outline" : "ghost"} className="w-full">
              Vai alle mie licenze
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
