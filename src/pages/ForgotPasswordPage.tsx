import { authRedirectUrl } from "@/lib/auth-redirect";
import { useState } from "react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: authRedirectUrl("/reset-password"),
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Seo title="Password dimenticata | StoreKey.eu" description="Recupera l'accesso al tuo account StoreKey.eu." path="/password-dimenticata" noindex />
      <div className="w-full max-w-sm">
        <Link to="/login" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="mr-1 h-4 w-4" /> Torna all'accesso
        </Link>
        <Logo size="lg" linkTo="/" className="mb-8" />
        <h1 className="text-2xl font-bold mb-2">Password dimenticata?</h1>
        {sent ? (
          <p className="text-sm text-muted-foreground">
            Se l'email è registrata, riceverai a breve un link per impostare una nuova password. Controlla anche lo spam.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-6">Inserisci la tua email: ti invieremo un link per reimpostarla.</p>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Button className="w-full" disabled={loading}>{loading ? "Invio..." : "Invia link"}</Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
