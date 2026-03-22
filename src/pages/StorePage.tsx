import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function StorePage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-4">Store — Prossimamente</h1>
        <p className="text-muted-foreground mb-6">Il catalogo app e prodotti sarà disponibile a breve.</p>
        <Link to="/">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Torna alla home
          </Button>
        </Link>
      </div>
    </div>
  );
}
