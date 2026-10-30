import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Shield, CreditCard, Smartphone, Lock, CheckCircle, ArrowLeft,
  ShieldCheck, AlertTriangle, RefreshCw, Banknote,
} from "lucide-react";
import { REFUND_WINDOW, REFUND_WINDOW_CLAUSE } from "@/lib/refund";

const paymentMethods = [
  {
    icon: CreditCard,
    title: "Carte di Credito e Debito",
    description: "Visa, Mastercard, American Express. Tutte le transazioni sono protette da crittografia SSL a 256 bit.",
    fee: "~1,4% + €0,25",
  },
  {
    icon: Smartphone,
    title: "Apple Pay",
    description: "Pagamento istantaneo con Face ID o Touch ID. Nessun dato della carta viene condiviso con il venditore.",
    fee: "~1,4% + €0,25",
  },
  {
    icon: Smartphone,
    title: "Google Pay",
    description: "Checkout veloce su Android e Chrome. I dati della carta sono tokenizzati e mai esposti.",
    fee: "~1,4% + €0,25",
  },
];

const securityFeatures = [
  {
    icon: ShieldCheck,
    title: "3D Secure 2.0",
    description:
      "Ogni pagamento con carta è protetto da autenticazione 3D Secure 2.0. Il tuo istituto bancario verifica la tua identità tramite l'app della banca o un codice OTP, rendendo praticamente impossibile l'uso fraudolento della tua carta.",
  },
  {
    icon: Lock,
    title: "Crittografia End-to-End",
    description:
      "Tutti i dati di pagamento sono crittografati con protocollo TLS 1.3 e non vengono mai memorizzati sui nostri server. I pagamenti sono elaborati direttamente da Stripe, certificato PCI DSS Livello 1.",
  },
  {
    icon: RefreshCw,
    title: "Protezione Acquirenti",
    description:
      `Se non ricevi il prodotto acquistato o la chiave di licenza non è valida, puoi richiedere un rimborso completo ${REFUND_WINDOW_CLAUSE}. Il nostro team verifica ogni richiesta entro 24 ore.`,
  },
  {
    icon: AlertTriangle,
    title: "Anti-Frode Avanzato",
    description:
      "Il nostro sistema analizza ogni transazione in tempo reale con machine learning per bloccare attività sospette prima che si completino, proteggendo sia acquirenti che venditori.",
  },
];

export default function SecurePaymentsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Pagamenti sicuri: carte, Apple Pay, Google Pay e 3D Secure | StoreKey.eu"
        description="Come funzionano i pagamenti su StoreKey.eu: metodi accettati, commissioni, autenticazione 3D Secure 2.0, crittografia e politica di rimborso."
        path="/pagamenti-sicuri"
      />
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Logo />
          <CartButton />
          <Link to="/store">
            <Button variant="outline" size="sm">
              Vai allo Store
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        {/* Back */}
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Torna alla home
        </Link>

        {/* Hero */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary/10 mb-6">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-4">Pagamenti Sicuri</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            La tua sicurezza è la nostra priorità. Ogni transazione su StoreKey è protetta
            da tecnologie di crittografia e autenticazione di livello bancario.
          </p>
        </div>

        {/* Security Features */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Come proteggiamo i tuoi pagamenti</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {securityFeatures.map((feature) => (
              <Card key={feature.title} className="border-border/60">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <feature.icon className="h-5 w-5 text-primary" />
                    </div>
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Payment Methods */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Metodi di pagamento accettati</h2>
          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <Card key={method.title} className="border-border/60">
                <CardContent className="flex items-center gap-4 py-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <method.icon className="h-5 w-5 text-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm">{method.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{method.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap hidden sm:block">
                    {method.fee}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Buyer Protection */}
        <section className="mb-16">
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="py-8 text-center">
              <Banknote className="h-10 w-10 text-primary mx-auto mb-4" />
              <h2 className="text-xl font-bold mb-3">Garanzia Soddisfatti o Rimborsati</h2>
              <p className="text-sm text-muted-foreground max-w-lg mx-auto mb-6 leading-relaxed">
                Se la chiave di licenza acquistata non funziona o non corrisponde alla descrizione,
                hai {REFUND_WINDOW} dall'acquisto per chiedere il rimborso: verifichiamo la
                richiesta e, se accolta, procediamo al rimborso completo.
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-sm">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-primary" />
                  Rimborso entro {REFUND_WINDOW}
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-primary" />
                  Risposta entro 24 ore
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-primary" />
                  Supporto via email
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* FAQ */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Domande frequenti</h2>
          <div className="space-y-4">
            {[
              {
                q: "I miei dati della carta vengono salvati?",
                a: "No. I dati della tua carta non vengono mai memorizzati sui nostri server. Tutti i pagamenti sono elaborati direttamente da Stripe, che è certificato PCI DSS Livello 1, il più alto livello di sicurezza nel settore dei pagamenti.",
              },
              {
                q: "Cos'è il 3D Secure 2.0?",
                a: "È un protocollo di sicurezza che richiede un'autenticazione aggiuntiva (tramite app bancaria, SMS o biometria) prima di completare un pagamento. Questo rende praticamente impossibile che qualcuno usi la tua carta senza autorizzazione.",
              },
              {
                q: "Come posso richiedere un rimborso?",
                a: `Se la licenza acquistata non funziona o non corrisponde alla descrizione, contatta il nostro supporto ${REFUND_WINDOW_CLAUSE}. Verificheremo la tua richiesta e procederemo al rimborso entro 24 ore lavorative.`,
              },
              {
                q: "Perché la commissione è solo del 10%?",
                a: "StoreKey trattiene solo il 10% sulle vendite, rispetto al 30% degli altri store. Questo significa prezzi più bassi per gli acquirenti e margini più alti per i venditori. Tutti vincono.",
              },
            ].map((faq) => (
              <Card key={faq.q} className="border-border/60">
                <CardContent className="py-4">
                  <h3 className="font-semibold text-sm mb-1.5">{faq.q}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <div className="text-center">
          <Link to="/store">
            <Button size="lg">
              Esplora lo Store
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
