import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Logo from "@/components/Logo";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ShoppingBag, Store, Chrome, Apple } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";

type AccountType = "user" | "vendor";

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const [accountType, setAccountType] = useState<AccountType>(
    searchParams.get("tipo") === "venditore" ? "vendor" : "user",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name, account_type: accountType },
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Account creato! Controlla la tua email per confermare.");
      navigate("/login");
    }
  };

  const handleOAuthRegister = async (provider: "google" | "apple") => {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error(provider === "google" ? "Errore registrazione con Google" : "Errore registrazione con Apple");
      return;
    }
    if (result.redirected) return;
    // Sessione già impostata dal popup OAuth: entra come cliente
    toast.success("Account creato! Benvenuto su StoreKey.eu");
    navigate("/my-licenses");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Seo
        title="Registrati come acquirente o venditore | StoreKey.eu"
        description="Crea il tuo account StoreKey.eu: acquista app, giochi e licenze o inizia a vendere i tuoi prodotti pagando solo il 10% di commissione."
        path="/register"
      />
      <div className="w-full max-w-sm">
        <Link to="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="mr-1 h-4 w-4" /> Torna alla home
        </Link>
        <Logo size="lg" linkTo="/" className="mb-8" />
        <h1 className="text-2xl font-bold mb-2">Crea il tuo account</h1>
        <p className="text-sm text-muted-foreground mb-6">Scegli il tipo di account: potrai sempre cambiarlo in seguito.</p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => setAccountType("user")}
            className={`rounded-lg border p-4 text-left transition-colors ${
              accountType === "user"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }`}
          >
            <ShoppingBag className="h-5 w-5 mb-2 text-primary" />
            <p className="font-semibold text-sm">Cliente</p>
            <p className="text-xs text-muted-foreground mt-1">Acquisto app, giochi e licenze</p>
          </button>
          <button
            type="button"
            onClick={() => setAccountType("vendor")}
            className={`rounded-lg border p-4 text-left transition-colors ${
              accountType === "vendor"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }`}
          >
            <Store className="h-5 w-5 mb-2 text-primary" />
            <p className="font-semibold text-sm">Venditore</p>
            <p className="text-xs text-muted-foreground mt-1">Vendo i miei prodotti (10% di commissione)</p>
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleRegister}>
          <Input placeholder="Nome completo" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input type="password" placeholder="Password (min. 6 caratteri)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          <Button className="w-full active:scale-[0.97] transition-transform" disabled={loading}>
            {loading ? "Creazione..." : accountType === "vendor" ? "Crea account venditore" : "Crea account cliente"}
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
        <div className="grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" onClick={() => handleOAuthRegister("google")}>
            <Chrome className="mr-2 h-4 w-4" /> Google
          </Button>
          <Button type="button" variant="outline" onClick={() => handleOAuthRegister("apple")}>
            <Apple className="mr-2 h-4 w-4" /> Apple
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Con Google o Apple l'account viene creato come Cliente: per vendere, lo staff può convertirti in seguito.
        </p>
        <p className="text-sm text-muted-foreground mt-6 text-center">
          Hai già un account?{" "}
          <Link to="/login" className="text-primary hover:underline">Accedi</Link>
        </p>
      </div>
    </div>
  );
}
