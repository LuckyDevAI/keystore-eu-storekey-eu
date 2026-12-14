import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Chrome, Apple } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";
import { dashboardPathFor, type AppRole } from "@/hooks/useUserRole";

// Dopo l'accesso, ogni tipo di account va alla propria dashboard.
const redirectToDashboard = async (navigate: (path: string) => void) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return navigate("/login");
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  navigate(dashboardPathFor((data?.map((r) => r.role) as AppRole[]) ?? []));
};

// Blocco progressivo dei tentativi di accesso falliti (anti brute force).
const ATTEMPTS_KEY = "storekey-login-attempts";
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 5;

type Attempts = { count: number; lockedUntil: number };

const readAttempts = (): Attempts => {
  try {
    return JSON.parse(localStorage.getItem(ATTEMPTS_KEY) ?? "") as Attempts;
  } catch {
    return { count: 0, lockedUntil: 0 };
  }
};

const writeAttempts = (value: Attempts) => {
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(value));
  } catch {
    /* storage non disponibile */
  }
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const attempts = readAttempts();
    if (attempts.lockedUntil > Date.now()) {
      const minutes = Math.ceil((attempts.lockedUntil - Date.now()) / 60000);
      toast.error(
        `Troppi tentativi non riusciti. Riprova tra ${minutes} minut${minutes === 1 ? "o" : "i"}.`,
      );
      return;
    }

    setLoading(true);
    // Blocco lato server: la funzione "login-guard" verifica la password e conta gli errori.
    const { data: guard, error: guardErr } = await supabase.functions.invoke("login-guard", { body: { email, password } });
    let error: { message: string } | null = null;
    if (guard?.locked_minutes > 0) {
      setLoading(false);
      const m = guard.locked_minutes;
      toast.error(`Troppi tentativi non riusciti. Riprova tra ${m} minut${m === 1 ? "o" : "i"}.`);
      return;
    }
    if (guard?.session) {
      const { error: sErr } = await supabase.auth.setSession(guard.session);
      if (sErr) error = sErr;
    } else {
      error = { message: guard?.error ?? guardErr?.message ?? "Credenziali non valide" };
    }
    setLoading(false);
    if (error) {
      const count = (attempts.count ?? 0) + 1;
      if (count >= MAX_ATTEMPTS) {
        writeAttempts({ count: 0, lockedUntil: Date.now() + LOCK_MINUTES * 60000 });
        toast.error(
          `Accesso bloccato per ${LOCK_MINUTES} minuti dopo ${MAX_ATTEMPTS} tentativi non riusciti.`,
        );
      } else {
        writeAttempts({ count, lockedUntil: 0 });
        toast.error(`${error.message} (tentativo ${count} di ${MAX_ATTEMPTS})`);
      }
    } else {
      writeAttempts({ count: 0, lockedUntil: 0 });
      toast.success("Accesso effettuato!");
      await redirectToDashboard(navigate);
    }
  };

  const handleOAuthLogin = async (provider: "google" | "apple" | "microsoft") => {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      const label = { google: "Google", apple: "Apple", microsoft: "Microsoft" }[provider];
      toast.error(`Errore accesso con ${label}`);
      return;
    }
    if (result.redirected) return;
    // Sessione già impostata dal popup OAuth
    toast.success("Accesso effettuato!");
    await redirectToDashboard(navigate);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Seo
        title="Accedi al tuo account | StoreKey.eu"
        description="Accedi a StoreKey.eu per gestire le tue licenze acquistate o la tua dashboard venditore. Login con email, Google o Apple."
        path="/login"
      />
      <div className="w-full max-w-sm">
        <Link to="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="mr-1 h-4 w-4" /> Torna alla home
        </Link>
        <Logo size="lg" linkTo="/" className="mb-8" />
        <h1 className="text-2xl font-bold mb-2">Accedi</h1>
        <p className="text-sm text-muted-foreground mb-6">Inserisci le tue credenziali per accedere.</p>
        <form className="space-y-4" onSubmit={handleLogin}>
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <div className="text-right -mt-2">
            <Link to="/password-dimenticata" className="text-sm text-primary hover:underline">Password dimenticata?</Link>
          </div>
          <Button className="w-full active:scale-[0.97] transition-transform" disabled={loading}>
            {loading ? "Accesso..." : "Accedi"}
          </Button>
        </form>
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Oppure continua con</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button type="button" variant="outline" onClick={() => handleOAuthLogin("google")}>
            <Chrome className="mr-1 h-4 w-4" /> Google
          </Button>
          <Button type="button" variant="outline" onClick={() => handleOAuthLogin("apple")}>
            <Apple className="mr-1 h-4 w-4" /> Apple
          </Button>
          <Button type="button" variant="outline" onClick={() => handleOAuthLogin("microsoft")}>
            <svg className="mr-1 h-4 w-4" viewBox="0 0 23 23" aria-hidden="true">
              <path fill="currentColor" d="M1 1h10v10H1zM12 1h10v10H12zM1 12h10v10H1zM12 12h10v10H12z" />
            </svg>
            Microsoft
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mt-6 text-center">
          Nuovo cliente? Continua con Google, Apple o Microsoft: l'account viene creato in automatico.
        </p>
        <p className="text-sm text-muted-foreground mt-3 text-center">
          Sei un venditore?{" "}
          <Link
            to="/register?tipo=venditore"
            className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-full bg-vendor-cta text-vendor-cta-foreground font-semibold text-sm shadow-[0_4px_20px_-2px_hsl(var(--vendor-cta)/0.6)] ring-1 ring-inset ring-white/40 transition-all duration-200 hover:shadow-[0_6px_28px_-2px_hsl(var(--vendor-cta)/0.8)] hover:-translate-y-0.5 active:translate-y-0"
          >
            Accedi come venditore
          </Link>
        </p>
      </div>
    </div>
  );
}
