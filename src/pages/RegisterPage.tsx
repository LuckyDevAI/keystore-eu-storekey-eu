import { authRedirectUrl } from "@/lib/auth-redirect";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Pagina di registrazione riservata ai venditori.
export default function RegisterPage() {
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
        data: { display_name: name, account_type: "vendor" },
        emailRedirectTo: authRedirectUrl("/"),
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Account venditore creato! Controlla la tua email per confermare.");
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Seo
        title="Diventa venditore | StoreKey.eu"
        description="Crea il tuo account venditore StoreKey.eu e vendi app, giochi e licenze pagando solo il 10% di commissione."
        path="/register"
      />
      <div className="w-full max-w-sm">
        <Link to="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="mr-1 h-4 w-4" /> Torna alla home
        </Link>
        <Logo size="lg" linkTo="/" className="mb-8" />
        <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
          <Store className="h-6 w-6 text-primary" /> Diventa venditore
        </h1>
        <p className="text-sm text-muted-foreground mb-6">Vendi i tuoi prodotti su StoreKey.eu con solo il 10% di commissione.</p>

        <form className="space-y-4" onSubmit={handleRegister}>
          <Input placeholder="Nome completo" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input type="password" placeholder="Password (min. 6 caratteri)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          <Button className="w-full active:scale-[0.97] transition-transform" disabled={loading}>
            {loading ? "Creazione..." : "Crea account venditore"}
          </Button>
        </form>
        <p className="text-sm text-muted-foreground mt-6 text-center">
          Hai già un account venditore?{" "}
          <Link to="/login" className="text-primary hover:underline">Accedi</Link>
        </p>
      </div>
    </div>
  );
}
