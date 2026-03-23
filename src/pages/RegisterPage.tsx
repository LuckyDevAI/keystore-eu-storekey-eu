import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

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
        data: { display_name: name },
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

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <Link to="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="mr-1 h-4 w-4" /> Torna alla home
        </Link>
        <div className="flex items-center gap-2 mb-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm" style={{ fontFamily: "'Space Grotesk', system-ui" }}>
            K10
          </div>
          <span className="text-lg font-semibold" style={{ fontFamily: "'Space Grotesk', system-ui" }}>
            KeyStore<span className="text-primary">10</span>.eu
          </span>
        </div>
        <h1 className="text-2xl font-bold mb-2">Crea il tuo account</h1>
        <p className="text-sm text-muted-foreground mb-6">Inizia a vendere o acquistare su KeyStore10.</p>
        <form className="space-y-4" onSubmit={handleRegister}>
          <Input placeholder="Nome completo" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input type="password" placeholder="Password (min. 6 caratteri)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          <Button className="w-full active:scale-[0.97] transition-transform" disabled={loading}>
            {loading ? "Creazione..." : "Crea account"}
          </Button>
        </form>
        <p className="text-sm text-muted-foreground mt-6 text-center">
          Hai già un account?{" "}
          <Link to="/login" className="text-primary hover:underline">Accedi</Link>
        </p>
      </div>
    </div>
  );
}
