import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Accesso effettuato!");
      navigate("/dashboard");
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
        <h1 className="text-2xl font-bold mb-2">Accedi</h1>
        <p className="text-sm text-muted-foreground mb-6">Inserisci le tue credenziali per accedere.</p>
        <form className="space-y-4" onSubmit={handleLogin}>
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <Button className="w-full active:scale-[0.97] transition-transform" disabled={loading}>
            {loading ? "Accesso..." : "Accedi"}
          </Button>
        </form>
        <p className="text-sm text-muted-foreground mt-6 text-center">
          Non hai un account?{" "}
          <Link to="/register" className="text-primary hover:underline">Registrati</Link>
        </p>
      </div>
    </div>
  );
}
