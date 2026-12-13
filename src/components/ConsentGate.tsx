import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NO_REFUND_DELETION_EN, NO_REFUND_DELETION_IT, TERMS_VERSION, needsConsent } from "@/lib/consent";

const STEPS = [
  { t: "Benvenuto su StoreKey.eu", d: "Lo store europeo per app, giochi, licenze e abbonamenti, con solo il 10% di commissione per i venditori." },
  { t: "Acquista in sicurezza", d: "Aggiungi i prodotti al carrello o ai Preferiti dall'icona in alto. I pagamenti sono protetti con 3D Secure." },
  { t: "Le tue licenze", d: "Trovi chiavi e abbonamenti in «Le mie licenze». Dal tuo Account gestisci profilo, sicurezza e privacy." },
  { t: "Serve aiuto?", d: "L'assistente risponde subito alle domande frequenti; se non basta, apri una richiesta allo staff dal modulo di supporto." },
];

type P = { terms_accepted_at: string | null; no_refund_policy_accepted_at: string | null; terms_version: string | null; tutorial_seen_at: string | null };

export default function ConsentGate() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<P | null | undefined>(undefined);
  const [terms, setTerms] = useState(false);
  const [noRefund, setNoRefund] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!user) { setProfile(undefined); return; }
    supabase.from("profiles").select("terms_accepted_at, no_refund_policy_accepted_at, terms_version, tutorial_seen_at")
      .eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setProfile((data as P) ?? null));
  }, [user]);

  if (!user || profile === undefined) return null;

  const accept = async () => {
    setBusy(true);
    const now = new Date().toISOString();
    const patch = { terms_accepted_at: now, no_refund_policy_accepted_at: now, terms_version: TERMS_VERSION };
    const { error } = await supabase.from("profiles").update(patch).eq("user_id", user.id);
    setBusy(false);
    if (error) { toast.error("Impossibile salvare il consenso. Riprova."); return; }
    setProfile({ ...(profile ?? { tutorial_seen_at: null }), ...patch } as P);
  };

  const finishTutorial = async () => {
    const now = new Date().toISOString();
    setProfile({ ...(profile as P), tutorial_seen_at: now });
    await supabase.from("profiles").update({ tutorial_seen_at: now }).eq("user_id", user.id);
  };

  if (needsConsent(profile)) {
    return (
      <Dialog open>
        <DialogContent className="max-w-lg [&>button]:hidden" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Prima di continuare · Before you continue</DialogTitle>
            <DialogDescription>Per usare StoreKey.eu devi accettare le condizioni qui sotto. / To use StoreKey.eu you must accept the terms below.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm max-h-[55vh] overflow-y-auto">
            <label className="flex gap-3 items-start">
              <Checkbox checked={terms} onCheckedChange={(v) => setTerms(v === true)} aria-label="Accetto Termini e Privacy" />
              <span>Accetto i <Link to="/termini" target="_blank" className="text-primary underline">Termini e Condizioni</Link> e la <Link to="/privacy" target="_blank" className="text-primary underline">Privacy Policy</Link>. <em className="text-muted-foreground">I accept the Terms and Conditions and the Privacy Policy.</em></span>
            </label>
            <label className="flex gap-3 items-start">
              <Checkbox checked={noRefund} onCheckedChange={(v) => setNoRefund(v === true)} aria-label="Accetto la clausola di non rimborso" />
              <span>{NO_REFUND_DELETION_IT} <em className="block mt-1 text-muted-foreground">{NO_REFUND_DELETION_EN}</em></span>
            </label>
          </div>
          <div className="flex justify-between gap-2">
            <Button variant="ghost" onClick={() => signOut()}>Esci · Sign out</Button>
            <Button disabled={!terms || !noRefund || busy} onClick={accept}>Accetto e continuo · Accept</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!profile?.tutorial_seen_at) {
    const s = STEPS[step];
    return (
      <Dialog open onOpenChange={(o) => { if (!o) finishTutorial(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{s.t}</DialogTitle>
            <DialogDescription>{s.d}</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{step + 1} / {STEPS.length}</span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={finishTutorial}>Salta</Button>
              {step < STEPS.length - 1
                ? <Button onClick={() => setStep(step + 1)}>Avanti</Button>
                : <Button onClick={finishTutorial}>Inizia</Button>}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
  return null;
}
