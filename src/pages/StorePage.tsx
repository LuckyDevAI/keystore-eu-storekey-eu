import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { DIGITAL_WAIVER_LABEL, DIGITAL_WAIVER_ERROR } from "@/lib/refund";
import {
  Search, ShoppingCart, Star, Download, Loader2,
  CreditCard, Smartphone, Shield, Package,
} from "lucide-react";
import { toast } from "sonner";
import { billingSuffix } from "@/lib/billing";
import { useShopping } from "@/hooks/useShopping";
import { Heart } from "lucide-react";

type Product = {
  delivery_type?: string;
  billing_model?: string;
  billing_interval?: string | null;
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  currency: string;
  platform: string[] | null;
  rating: number | null;
  download_count: number | null;
  icon_url: string | null;
  vendor_id: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  app: "App",
  game: "Gioco",
  license: "Licenza",
  subscription: "Abbonamento",
  giftcard: "Gift Card",
  topup: "Ricarica",
  streaming: "Streaming",
  cloud: "Cloud",
  courses: "Corsi",
  dlc: "DLC",
  credit: "Crediti",
  dev: "Sviluppatori",
};

const DEMO_PRODUCTS: Product[] = [
  { id: "demo-1", name: "CleanMaster Pro", description: "Ottimizza e pulisci il tuo PC Windows in pochi click. Rimuove file temporanei, cache e velocizza il sistema.", category: "app", price: 19.99, currency: "EUR", platform: ["windows"], rating: 4.6, download_count: 12400, icon_url: null, vendor_id: "" },
  { id: "demo-2", name: "PhotoEdit Suite", description: "Editor fotografico professionale per Mac con filtri AI, ritocco avanzato e supporto RAW.", category: "app", price: 29.99, currency: "EUR", platform: ["macos"], rating: 4.8, download_count: 8700, icon_url: null, vendor_id: "" },
  { id: "demo-3", name: "Galaxy Conquest", description: "Strategia spaziale in tempo reale. Costruisci la tua flotta e conquista la galassia.", category: "game", price: 14.99, currency: "EUR", platform: ["windows", "macos"], rating: 4.3, download_count: 23100, icon_url: null, vendor_id: "" },
  { id: "demo-4", name: "Microsoft Office 2024", description: "Licenza perpetua per Word, Excel, PowerPoint e Outlook. Attivazione immediata.", category: "license", price: 89.99, currency: "EUR", platform: ["windows", "macos"], rating: 4.9, download_count: 54200, icon_url: null, vendor_id: "" },
  { id: "demo-5", name: "NordVPN Premium", description: "Abbonamento annuale VPN con 5500+ server in 60 paesi. Privacy totale e velocità garantita.", category: "subscription", price: 49.99, currency: "EUR", platform: ["windows", "macos", "android", "ios"], rating: 4.7, download_count: 31800, icon_url: null, vendor_id: "" },
  { id: "demo-6", name: "DungeonRaider II", description: "RPG action con mondo aperto, 200+ quest e modalità cooperativa online.", category: "game", price: 24.99, currency: "EUR", platform: ["windows"], rating: 4.5, download_count: 18300, icon_url: null, vendor_id: "" },
  { id: "demo-7", name: "Windows 11 Pro Key", description: "Chiave di attivazione originale Windows 11 Professional. Consegna istantanea via email.", category: "license", price: 45.00, currency: "EUR", platform: ["windows"], rating: 4.8, download_count: 67500, icon_url: null, vendor_id: "" },
  { id: "demo-8", name: "Spotify Premium 12 mesi", description: "Abbonamento annuale Spotify Premium. Musica senza pubblicità, download offline.", category: "subscription", price: 99.99, currency: "EUR", platform: ["android", "ios", "windows", "macos"], rating: 4.9, download_count: 42000, icon_url: null, vendor_id: "" },
  { id: "demo-9", name: "CodeStudio IDE", description: "IDE professionale con AI integrata, debugging avanzato e supporto per 50+ linguaggi.", category: "app", price: 9.99, currency: "EUR", platform: ["windows", "macos"], rating: 4.4, download_count: 15600, icon_url: null, vendor_id: "" },
  { id: "demo-10", name: "Kaspersky Total Security", description: "Antivirus completo con protezione ransomware, firewall e parental control. Licenza 1 anno.", category: "license", price: 34.99, currency: "EUR", platform: ["windows", "macos"], rating: 4.6, download_count: 28900, icon_url: null, vendor_id: "" },
  { id: "demo-11", name: "Racing Thunder", description: "Simulatore di corse arcade con 80+ auto e 30 circuiti reali. Multiplayer online.", category: "game", price: 19.99, currency: "EUR", platform: ["windows"], rating: 4.2, download_count: 9800, icon_url: null, vendor_id: "" },
  { id: "demo-12", name: "Adobe Creative Cloud", description: "Abbonamento mensile a Photoshop, Illustrator, Premiere Pro e 20+ app creative.", category: "subscription", price: 54.99, currency: "EUR", platform: ["windows", "macos"], rating: 4.8, download_count: 38700, icon_url: null, vendor_id: "" },
  { id: "demo-13", name: "Google Play Gift Card 25€", description: "Ricarica da 25 € per app, giochi e abbonamenti su Google Play. Codice consegnato in modo tracciato.", category: "giftcard", price: 25.00, currency: "EUR", platform: ["android"], rating: 4.7, download_count: 21300, icon_url: null, vendor_id: "" },
  { id: "demo-14", name: "PlayStation Network Card 50€", description: "Gift card PSN da 50 € per giochi, DLC e abbonamento PlayStation Plus. Origine verificata.", category: "giftcard", price: 50.00, currency: "EUR", platform: ["ps5", "ps4"], rating: 4.8, download_count: 17600, icon_url: null, vendor_id: "" },
];

export default function StorePage() {
  const { user } = useAuth();
  const shopping = useShopping();
  const { isVendor } = useUserRole();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [waiverProduct, setWaiverProduct] = useState<Product | null>(null);
  const [waiverAccepted, setWaiverAccepted] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (!error) {
      const dbProducts = data || [];
      setProducts(dbProducts.length > 0 ? dbProducts : DEMO_PRODUCTS);
    } else {
      setProducts(DEMO_PRODUCTS);
    }
    setLoading(false);
  };

  const handleCheckout = async (product: Product) => {
    if (product.id.startsWith("demo-")) {
      toast.info("Prodotto demo — registrati come venditore per pubblicare prodotti reali!");
      return;
    }
    if (!user) {
      toast.error("Devi effettuare il login per acquistare");
      return;
    }
    // Prima del pagamento: conferma con rinuncia al recesso (consegna immediata).
    setWaiverAccepted(false);
    setWaiverProduct(product);
  };

  const confirmCheckout = async () => {
    const product = waiverProduct;
    if (!product) return;
    if (!waiverAccepted) {
      toast.error(DIGITAL_WAIVER_ERROR);
      return;
    }
    setWaiverProduct(null);
    setCheckingOut(product.id);
    // Stripe Checkout refuses to load inside frames (editor preview). Open the tab
    // synchronously during the click so browsers don't block it as a popup, then
    // point it at Stripe once the session exists. Never navigate the frame itself.
    const inFrame = window.self !== window.top;
    const popup = inFrame ? window.open("", "_blank") : null;
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { product_id: product.id, digital_waiver: true },
      });

      if (error) throw error;
      if (!data?.checkout_url) throw new Error("URL checkout non disponibile");

      if (!inFrame) {
        window.location.href = data.checkout_url;
      } else if (popup && !popup.closed) {
        popup.opener = null;
        popup.location.href = data.checkout_url;
        toast.success("Pagamento aperto in una nuova scheda");
      } else {
        toast("Apri il pagamento", {
          description: "Il browser ha bloccato la nuova scheda.",
          action: {
            label: "Apri",
            onClick: () => window.open(data.checkout_url, "_blank", "noopener,noreferrer"),
          },
          duration: 30000,
        });
      }
    } catch (err: any) {
      popup?.close();
      toast.error(err.message || "Errore durante il checkout");
    } finally {
      setCheckingOut(null);
    }
  };

  const filtered = products.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !selectedCategory || p.category === selectedCategory;
    return matchSearch && matchCategory;
  });

  const categories = ["app", "game", "license", "subscription", "giftcard", "topup", "streaming", "cloud", "courses", "dlc", "credit", "dev"];

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Store — App, giochi, licenze e gift card | StoreKey.eu"
        description="Sfoglia il catalogo StoreKey.eu: app, giochi, licenze software, abbonamenti e gift card per Windows, macOS, Linux, Android e iOS, con pagamenti sicuri in euro."
        path="/store"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Store StoreKey.eu",
            url: "https://storekey.eu/store",
            inLanguage: "it",
            about: ["App", "Giochi", "Licenze software", "Abbonamenti", "Gift card"],
          },
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Catalogo StoreKey.eu",
            numberOfItems: filtered.length,
            itemListElement: filtered.slice(0, 30).map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "SoftwareApplication",
                name: p.name,
                description: p.description || undefined,
                applicationCategory: p.category,
                operatingSystem: (p.platform || []).join(", ") || undefined,
                image: p.icon_url || undefined,
                offers: {
                  "@type": "Offer",
                  price: Number(p.price).toFixed(2),
                  priceCurrency: p.currency || "EUR",
                  availability: "https://schema.org/InStock",
                  url: "https://storekey.eu/store",
                },
              },
            })),
          },
        ]}
      />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Logo />
          <div className="flex items-center gap-3">
            <CartButton />
            {user ? (
              <>
                <Link to="/my-licenses">
                  <Button variant="ghost" size="sm" className="text-xs">Le mie licenze</Button>
                </Link>
                {isVendor && (
                  <Link to="/dashboard">
                    <Button variant="ghost" size="sm" className="text-xs">Dashboard venditore</Button>
                  </Link>
                )}
              </>
            ) : (
              <Link to="/login">
                <Button variant="outline" size="sm">Accedi</Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Hero */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Store</h1>
          <p className="text-muted-foreground">
            Scopri app, giochi, licenze software, abbonamenti e gift card. Commissioni solo 10%.
          </p>
        </div>

        {/* Payment methods banner */}
        <div className="mb-6 p-4 rounded-lg border border-border bg-muted/30 flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Shield className="h-4 w-4 text-primary" />
            <span>3D Secure 2.0</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <CreditCard className="h-4 w-4" />
            <span>Carta di credito</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Smartphone className="h-4 w-4" />
            <span>Apple Pay / Google Pay</span>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cerca prodotti..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(null)}
            >
              Tutti
            </Button>
            {categories.map((c) => (
              <Button
                key={c}
                variant={selectedCategory === c ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(c)}
              >
                {CATEGORY_LABELS[c]}
              </Button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="text-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
            Caricamento...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Package className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nessun prodotto trovato</h3>
            <p className="text-muted-foreground text-sm">Prova a modificare i filtri di ricerca.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((product) => (
              <Card key={product.id} className="flex flex-col hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      {product.icon_url ? (
                        <img
                          src={product.icon_url}
                          alt={product.name}
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Package className="h-5 w-5 text-primary" />
                        </div>
                      )}
                      <div>
                        <CardTitle className="text-sm leading-tight">{product.name}</CardTitle>
                        <Badge variant="secondary" className="text-[10px] mt-1">
                          {CATEGORY_LABELS[product.category] || product.category}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 pb-3">
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {product.description || "Nessuna descrizione disponibile."}
                  </p>
                  <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                    {product.rating ? (
                      <span className="flex items-center gap-0.5">
                        <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
                        {product.rating}
                      </span>
                    ) : null}
                    {product.download_count ? (
                      <span className="flex items-center gap-0.5">
                        <Download className="h-3 w-3" />
                        {product.download_count}
                      </span>
                    ) : null}
                    {product.platform?.map((p) => (
                      <Badge key={p} variant="outline" className="text-[10px] px-1.5 py-0">
                        {p}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
                <CardFooter className="notranslate pt-0 flex flex-col items-stretch gap-2" translate="no">
                  <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-bold">
                    €{product.price.toFixed(2)}
                    <span className="text-xs font-normal">{billingSuffix(product)}</span>
                  </span>
                  <Button
                    size="sm"
                    onClick={() => handleCheckout(product)}
                    disabled={checkingOut === product.id}
                  >
                    {checkingOut === product.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                        {product.billing_model === "subscription" ? "Abbonati" : "Acquista"}
                      </>
                    )}
                  </Button>
                  </div>
                  <Button variant="outline" size="sm" className="w-full" onClick={() => shopping.add(product)}>
                    <ShoppingCart className="mr-1.5 h-4 w-4" />+ Aggiungi al Carrello
                  </Button>
                  <Button variant="ghost" size="sm" className="w-full" aria-pressed={shopping.favorites.some(p => p.id === product.id)} onClick={() => shopping.toggleFavorite(product)}>
                    <Heart className={`mr-1.5 h-4 w-4 ${shopping.favorites.some(p => p.id === product.id) ? "fill-current text-destructive" : ""}`} />
                    {shopping.favorites.some(p => p.id === product.id) ? "Nei Preferiti" : "+ Preferiti"}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Conferma acquisto con rinuncia al recesso per consegna digitale immediata */}
      <Dialog open={!!waiverProduct} onOpenChange={(open) => !open && setWaiverProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Conferma l'acquisto</DialogTitle>
            <DialogDescription>
              {waiverProduct?.name} — €{waiverProduct?.price.toFixed(2)}{billingSuffix(waiverProduct ?? undefined)}. Consegna digitale immediata.
              {waiverProduct?.billing_model === "subscription" && " Rinnovo automatico; disdetta alla fine del periodo pagato dalle tue licenze."}
            </DialogDescription>
          </DialogHeader>
          <label className="flex items-start gap-3 rounded-md border border-border p-3 cursor-pointer text-sm leading-snug">
            <Checkbox
              checked={waiverAccepted}
              onCheckedChange={(v) => setWaiverAccepted(v === true)}
              className="mt-0.5"
            />
            <span>{DIGITAL_WAIVER_LABEL}</span>
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWaiverProduct(null)}>Annulla</Button>
            <Button onClick={confirmCheckout} disabled={!waiverAccepted}>
              Vai al pagamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
