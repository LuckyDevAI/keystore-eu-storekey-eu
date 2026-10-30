import { ReactNode, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MfaSetup from "@/components/MfaSetup";
import Logo from "@/components/Logo";
import { toast } from "sonner";

type State = "loading" | "ok" | "challenge" | "enroll";

/**
 * Richiede il codice Authenticator a chi l'ha attivato; per staff e venditori
 * (required) obbliga anche ad attivarlo prima di entrare.
 */
export default function MfaGate({ required, children }: { required: boolean; children: ReactNode }) {
  const [state, setState] = useState<State>("loading");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const check = async () => {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data?.currentLevel === "aal2") return setState("ok");
    if (data?.nextLevel === "aal2") {
      const { data: f } = await supabase.auth.mfa.listFactors();
      setFactorId(f?.totp?.find((x) => x.status === "verified")?.id ?? null);
      return setState("challenge");
    }
    setState(required ? "enroll" : "ok");
  };
  useEffect(() => { check(); }, [required]);

  const verify = async () => {
    if (!factorId) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (error) return toast.error("Codice non valido");
    setCode("");
    check();
  };

  if (state === "ok") return <>{children}</>;
  if (state === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-md space-y-6">
        <Logo size="lg" linkTo="/" />
        {state === "challenge" ? (
          <div className="space-y-3">
            <h1 className="text-2xl font-bold">Codice di sicurezza</h1>
            <p className="text-sm text-muted-foreground">Inserisci il codice di 6 cifre dalla tua app Authenticator.</p>
            <div className="flex gap-2">
              <Input autoFocus inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
              <Button onClick={verify} disabled={busy || code.trim().length !== 6}>Verifica</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <h1 className="text-2xl font-bold">Proteggi il tuo account</h1>
            <p className="text-sm text-muted-foreground">Per staff e venditori la verifica in due passaggi è obbligatoria.</p>
            <MfaSetup onVerified={check} />
          </div>
        )}
        <Button variant="ghost" onClick={() => supabase.auth.signOut()}>Esci</Button>
      </div>
    </div>
  );
}
