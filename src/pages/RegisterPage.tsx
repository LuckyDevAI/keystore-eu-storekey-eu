import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";

export default function RegisterPage() {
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
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <Input placeholder="Nome completo" />
          <Input type="email" placeholder="Email" />
          <Input type="password" placeholder="Password" />
          <Button className="w-full active:scale-[0.97] transition-transform">Crea account</Button>
        </form>
        <p className="text-sm text-muted-foreground mt-6 text-center">
          Hai già un account?{" "}
          <Link to="/login" className="text-primary hover:underline">Accedi</Link>
        </p>
      </div>
    </div>
  );
}
