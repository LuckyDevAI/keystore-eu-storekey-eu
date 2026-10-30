import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";

type Enrolling = { factorId: string; qr: string; secret: string };

/** Attivazione/disattivazione della verifica in due passaggi (app Authenticator). */
export default function MfaSetup({ onVerified }: { onVerified?: () => void }) {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase.auth.mfa.listFactors();
    setFactorId(data?.totp?.find((f) => f.status === "verified")?.id ?? null);
  };
  useEffect(() => { load(); }, []);

  const start = async () => {
    setBusy(true);
    // Rimuove eventuali tentativi di attivazione rimasti a metà.
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `StoreKey ${Date.now()}` });
    setBusy(false);
    if (error || !data) return toast.error(error?.message ?? "Impossibile avviare l'attivazione");
    setEnrolling({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  };

  const verify = async () => {
    if (!enrolling) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrolling.factorId, code: code.trim() });
    setBusy(false);
    if (error) return toast.error("Codice non valido, riprova");
    toast.success("Verifica in due passaggi attivata");
    setEnrolling(null);
    setCode("");
    await load();
    onVerified?.();
  };

  const disable = async () => {
    if (!factorId) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Verifica in due passaggi disattivata");
    await load();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" />Verifica in due passaggi</CardTitle>
        <CardDescription>Codice di 6 cifre da Google Authenticator, Microsoft Authenticator o app simili.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {factorId && !enrolling && (
          <>
            <p className="text-sm text-primary font-medium">Attiva sul tuo account.</p>
            <Button variant="outline" onClick={disable} disabled={busy}>Disattiva</Button>
          </>
        )}
        {!factorId && !enrolling && <Button onClick={start} disabled={busy}>Attiva ora</Button>}
        {enrolling && (
          <div className="space-y-3">
            <p className="text-sm">1. Inquadra il codice QR con l'app Authenticator.</p>
            <img src={enrolling.qr} alt="Codice QR per l'app Authenticator" className="h-44 w-44 rounded bg-card" />
            <p className="text-xs text-muted-foreground break-all">Oppure inserisci a mano: <span className="notranslate font-mono">{enrolling.secret}</span></p>
            <p className="text-sm">2. Scrivi il codice di 6 cifre mostrato dall'app.</p>
            <div className="flex gap-2">
              <Input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
              <Button onClick={verify} disabled={busy || code.trim().length !== 6}>Conferma</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
