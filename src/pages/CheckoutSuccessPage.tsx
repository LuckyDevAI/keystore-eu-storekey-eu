import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Key, ArrowRight } from "lucide-react";
import Seo from "@/components/Seo";

export default function CheckoutSuccessPage() {

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <Seo
        title="Acquisto completato | KeyStore10.eu"
        description="Conferma dell'acquisto su KeyStore10.eu."
        path="/checkout/success"
        noindex
      />
      <Card className="max-w-md w-full text-center">
        <CardHeader>
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
          <CardTitle className="text-2xl">Acquisto completato!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            Il tuo pagamento è stato elaborato con successo. La tua licenza è stata generata automaticamente.
          </p>
          <div className="flex flex-col gap-2">
            <Link to="/my-licenses">
              <Button className="w-full">
                <Key className="mr-2 h-4 w-4" />
                Vai alle mie licenze
              </Button>
            </Link>
            <Link to="/store">
              <Button variant="outline" className="w-full">
                <ArrowRight className="mr-2 h-4 w-4" />
                Continua a comprare
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
