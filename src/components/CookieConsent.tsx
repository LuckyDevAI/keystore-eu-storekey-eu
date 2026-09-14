import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Cookie } from "lucide-react";

const STORAGE_KEY = "storekey-cookie-consent";

type Consent = {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;
};

export function getCookieConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch {
    return null;
  }
}

/**
 * Banner di consenso cookie conforme al GDPR: nessuna categoria opzionale è
 * attiva prima di una scelta esplicita, rifiutare è tanto facile quanto accettare.
 */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!getCookieConsent()) setVisible(true);
  }, []);

  const save = (value: { analytics: boolean; marketing: boolean }) => {
    const consent: Consent = {
      necessary: true,
      ...value,
      decidedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch {
      /* storage non disponibile: la scelta vale per questa sessione */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Preferenze cookie"
      className="fixed inset-x-0 bottom-0 z-[100] border-t border-border bg-background/95 backdrop-blur-lg p-4 sm:p-6"
    >
      <div className="mx-auto max-w-4xl">
        <div className="flex items-start gap-3">
          <Cookie className="h-5 w-5 shrink-0 text-primary mt-0.5" />
          <div className="flex-1 space-y-3">
            <p className="text-sm text-muted-foreground">
              Usiamo cookie tecnici necessari al funzionamento dello store e, solo con il
              tuo consenso, cookie di statistica e marketing. Puoi cambiare idea in
              qualsiasi momento.{" "}
              <Link to="/cookie" className="text-primary underline">
                Informativa cookie
              </Link>
            </p>

            {customizing && (
              <div className="space-y-3 rounded-md border border-border/60 p-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Necessari</p>
                    <p className="text-xs text-muted-foreground">
                      Accesso, carrello e sicurezza dei pagamenti. Sempre attivi.
                    </p>
                  </div>
                  <Switch checked disabled aria-label="Cookie necessari sempre attivi" />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Statistiche</p>
                    <p className="text-xs text-muted-foreground">
                      Misurazione anonima delle visite per migliorare lo store.
                    </p>
                  </div>
                  <Switch
                    checked={analytics}
                    onCheckedChange={setAnalytics}
                    aria-label="Cookie di statistica"
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Marketing</p>
                    <p className="text-xs text-muted-foreground">
                      Annunci e offerte personalizzate.
                    </p>
                  </div>
                  <Switch
                    checked={marketing}
                    onCheckedChange={setMarketing}
                    aria-label="Cookie di marketing"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
              {customizing ? (
                <Button size="sm" onClick={() => save({ analytics, marketing })}>
                  Salva le mie scelte
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCustomizing(true)}
                >
                  Personalizza
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => save({ analytics: false, marketing: false })}
              >
                Rifiuta tutto
              </Button>
              <Button
                size="sm"
                onClick={() => save({ analytics: true, marketing: true })}
              >
                Accetta tutto
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
