import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Key, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";

export default function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [state, setState] = useState<"loading" | "ok" | "error">(sessionId ? "loading" : "ok");
  const [licenseKey, setLicenseKey] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;

    (async () => {
      const { data, error } = await supabase.functions.invoke("verify-payment", {
        body: { session_id: sessionId },
      });
      if (!active) return;
      if (error || !data?.paid) {
        setState("error");
        return;
      }
      setLicenseKey(data.license_key ?? null);
      setState("ok");
    })();

    return () => {
      active = false;
    };
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Seo
        title="Acquisto completato | KeyStore10.eu"
        description="Conferma dell'acquisto su KeyStore10.eu."
        path="/checkout/success"
        noindex
      />
      <Card className="max-w-md w-full text-center">
        <CardHeader>
          {state === "loading" ? (
            <Loader2 className="h-16 w-16 text-primary mx-auto mb-4 animate-spin" />
          ) : state === "error" ? (
            <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
          ) : (
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
          )}
          <CardTitle className="text-2xl">
            {state === "loading"
              ? "Verifica del pagamento..."
              : state === "error"
                ? "Pagamento non confermato"
                : "Acquisto completato!"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            {state === "loading"
              ? "Stiamo confermando il pagamento e generando la tua licenza."
              : state === "error"
                ? "Non abbiamo ancora ricevuto la conferma del pagamento. Se l'addebito risulta effettuato, la licenza comparirà tra le tue licenze entro pochi minuti."
                : "Il tuo pagamento è stato elaborato con successo. La tua licenza è stata generata automaticamente."}
          </p>
          {licenseKey && (
            <div className="rounded-md border bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground mb-1">La tua chiave di licenza</p>
              <code className="text-sm font-mono break-all">{licenseKey}</code>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Link to="/my-licenses">
              <Button className="w-full">
                <Key className="mr-2 h-4 w-4" />
                Vai alle mie licenze
              </Button>
            </Link>
            <Link to="/store">
              <Button variant="outline" className="w-full">
                <ArrowRight className="mr-2 h-4 w-4" />
                Continua a comprare
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
