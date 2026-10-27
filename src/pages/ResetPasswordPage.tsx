import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    supabase.auth.getSession().then(({ data: { session } }) => session && setReady(true));
    return () => data.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("La password deve avere almeno 6 caratteri.");
    if (password !== confirm) return toast.error("Le password non coincidono.");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Password aggiornata! Ora puoi accedere.");
    await supabase.auth.signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Seo title="Nuova password | StoreKey.eu" description="Imposta una nuova password per il tuo account StoreKey.eu." path="/reset-password" noindex />
      <div className="w-full max-w-sm">
        <Logo size="lg" linkTo="/" className="mb-8" />
        <h1 className="text-2xl font-bold mb-2">Imposta nuova password</h1>
        {!ready ? (
          <p className="text-sm text-muted-foreground">Apri questa pagina dal link ricevuto via email. Se il link è scaduto, richiedine uno nuovo.</p>
        ) : (
          <form className="space-y-4 mt-6" onSubmit={handleSubmit}>
            <Input type="password" placeholder="Nuova password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Input type="password" placeholder="Conferma password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            <Button className="w-full" disabled={loading}>{loading ? "Salvataggio..." : "Salva password"}</Button>
          </form>
        )}
      </div>
    </div>
  );
}
