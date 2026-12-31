import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SellerPlans from "@/components/SellerPlans";
import VendorEarnings from "@/components/VendorEarnings";
import ComplianceChecker from "@/components/ComplianceChecker";
import VendorSecurityChecks from "@/components/VendorSecurityChecks";

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  BarChart3, Package, Plus, LogOut, Home, Euro, TrendingUp, ShoppingCart, Trash2, Edit, Key,
  Upload, ShieldAlert, ShieldCheck, Loader2, AlertTriangle, ExternalLink, CheckCircle, CreditCard,
} from "lucide-react";
import { useFileUpload } from "@/hooks/useFileUpload";
import { Progress } from "@/components/ui/progress";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { productSchema } from "@/lib/validation";
import { billingSuffix } from "@/lib/billing";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

type Product = {
  delivery_type: string;
  billing_model: string;
  billing_interval: string | null;
  activation_url: string | null;
  activation_instructions: string | null;
  billing_approved: boolean;
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  platform: string[] | null;
  status: string;
  download_count: number | null;
  rating: number | null;
  created_at: string;
};

const CATEGORIES = [
  { value: "app", label: "App Mobile" },
  { value: "game", label: "Gioco" },
  { value: "license", label: "Licenza Software" },
  { value: "subscription", label: "Abbonamento" },
  { value: "giftcard", label: "Gift Card" },
  { value: "topup", label: "Ricarica Telefonica" },
  { value: "streaming", label: "Streaming" },
  { value: "cloud", label: "Servizio Cloud" },
  { value: "courses", label: "Corso Digitale" },
  { value: "dlc", label: "DLC e Contenuti" },
  { value: "credit", label: "Crediti e Valuta Virtuale" },
  { value: "dev", label: "Per Sviluppatori" },
];

const mockChartData = [
  { month: "Gen", vendite: 12 },
  { month: "Feb", vendite: 19 },
  { month: "Mar", vendite: 8 },
  { month: "Apr", vendite: 25 },
  { month: "Mag", vendite: 32 },
  { month: "Giu", vendite: 28 },
];

export default function VendorDashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "overview";
  const changeTab = (value: string) => setSearchParams(prev => {
    const next = new URLSearchParams(prev);
    next.set("tab", value);
    return next;
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stripeStatus, setStripeStatus] = useState<{
    has_account: boolean;
    onboarding_complete: boolean;
    loading: boolean;
  }>({ has_account: false, onboarding_complete: false, loading: true });
  const [stripeOnboarding, setStripeOnboarding] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("app");
  const [price, setPrice] = useState("");
  const [deliveryType, setDeliveryType] = useState<"file" | "saas">("file");
  const [billingModel, setBillingModel] = useState<"one_time" | "subscription">("one_time");
  const [billingInterval, setBillingInterval] = useState<"month" | "year">("month");
  const [activationUrl, setActivationUrl] = useState("");
  const [activationInstructions, setActivationInstructions] = useState("");
  const [platforms, setPlatforms] = useState<string[]>(["android", "ios"]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { status: scanStatus, progress: scanProgress, uploadAndScan, reset: resetScan } = useFileUpload();

  useEffect(() => {
    checkBlockStatus();
    fetchProducts();
    fetchCategories();
    checkStripeStatus();
  }, [user]);

  const fetchCategories = async () => {
    const { data } = await supabase
      .from("categories")
      .select("id, name, slug")
      .order("name");
    setCategories(data || []);
  };

  const checkStripeStatus = async () => {
    if (!user) return;
    try {
      const { data: statusData } = await supabase.functions.invoke("vendor-onboarding?action=status");
      if (statusData) {
        setStripeStatus({
          has_account: statusData.has_account ?? false,
          onboarding_complete: statusData.onboarding_complete ?? false,
          loading: false,
        });
      }
    } catch {
      setStripeStatus(prev => ({ ...prev, loading: false }));
    }
  };

  const handleStripeOnboarding = async () => {
    setStripeOnboarding(true);
    try {
      const { data, error } = await supabase.functions.invoke("vendor-onboarding");
      if (error) throw error;
      if (data?.onboarding_url) {
        window.open(data.onboarding_url, "_blank");
      } else {
        toast.error("Errore nell'avvio dell'onboarding Stripe");
      }
    } catch (err: any) {
      toast.error(err.message || "Errore Stripe");
    } finally {
      setStripeOnboarding(false);
    }
  };

  const checkBlockStatus = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("blocked_accounts")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();
    if (data) setIsBlocked(true);
  };

  const fetchProducts = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("vendor_id", user.id)
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Errore nel caricamento prodotti");
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setDeliveryType("file"); setBillingModel("one_time"); setBillingInterval("month");
    setActivationUrl(""); setActivationInstructions("");
    setName("");
    setDescription("");
    setCategory("app");
    setPrice("");
    setPlatforms(["android", "ios"]);
    setEditingProduct(null);
    setSelectedFile(null);
    setErrors({});
    resetScan();
  };

  const clearError = (field: string) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const openEdit = (p: Product) => {
    setDeliveryType(p.delivery_type === "saas" ? "saas" : "file");
    setBillingModel(p.billing_model === "subscription" ? "subscription" : "one_time");
    setBillingInterval(p.billing_interval === "year" ? "year" : "month");
    setActivationUrl(p.activation_url ?? ""); setActivationInstructions(p.activation_instructions ?? "");
    setSelectedFile(null);
    setEditingProduct(p);
    setName(p.name);
    setDescription(p.description || "");
    setCategory(p.category);
    setPrice(String(p.price));
    setPlatforms(p.platform || ["android", "ios"]);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const parsed = productSchema.safeParse({ name, description, category, price, platforms, deliveryType, billingModel, billingInterval, activationUrl, activationInstructions });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      toast.error("Correggi i campi evidenziati");
      return;
    }
    setErrors({});

    const productData = {
      name: parsed.data.name,
      description: parsed.data.description || null,
      category: parsed.data.category,
      category_id: categories.find((c) => c.slug === parsed.data.category)?.id ?? null,
      price: parseFloat(parsed.data.price),
      platform: parsed.data.platforms,
      vendor_id: user.id,
      delivery_type: parsed.data.deliveryType,
      billing_model: parsed.data.billingModel,
      billing_interval: parsed.data.billingModel === "subscription" ? parsed.data.billingInterval : null,
      activation_url: parsed.data.deliveryType === "saas" ? parsed.data.activationUrl : null,
      activation_instructions: parsed.data.deliveryType === "saas" ? parsed.data.activationInstructions : null,
    };

    let productId = editingProduct?.id;

    if (editingProduct) {
      const { error } = await supabase
        .from("products")
        .update(productData as TablesUpdate<"products">)
        .eq("id", editingProduct.id);
      if (error) { toast.error(error.message); return; }
      toast.success("Prodotto aggiornato!");
    } else {
      const { data, error } = await supabase
        .from("products")
        .insert(productData as TablesInsert<"products">)
        .select("id")
        .single();
      if (error) { toast.error(error.message); return; }
      toast.success("Prodotto creato!");
      productId = data.id;
    }

    // Upload file and scan if selected
    if (deliveryType === "file" && selectedFile && productId && user) {
      await uploadAndScan(selectedFile, productId, user.id);
    }

    setDialogOpen(false);
    resetForm();
    fetchProducts();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Prodotto eliminato");
      fetchProducts();
    }
  };

  const handlePublish = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "published" ? "draft" : "published";
    const { error } = await supabase.from("products").update({ status: newStatus }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(newStatus === "published" ? "Pubblicato!" : "Rimesso in bozza");
      fetchProducts();
    }
  };

  const totalDownloads = products.reduce((sum, p) => sum + (p.download_count || 0), 0);
  const totalRevenue = products.length * 47.5; // placeholder
  const publishedCount = products.filter((p) => p.status === "published").length;

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const togglePlatform = (p: string) => {
    setPlatforms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Dashboard venditore | StoreKey.eu" description="Area riservata ai venditori StoreKey.eu per gestire prodotti, prezzi e pubblicazioni." path="/dashboard" noindex />
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <Badge variant="secondary" className="text-xs">Venditore</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <CartButton />
            <span className="text-sm text-muted-foreground hidden sm:inline">{user?.email}</span>
            <Link to="/">
              <Button variant="ghost" size="icon"><Home className="h-4 w-4" /></Button>
            </Link>
            <Link to="/dashboard/licenses">
              <Button variant="ghost" size="sm" className="text-xs">
                <Key className="mr-1 h-3.5 w-3.5" /> Licenze vendute
              </Button>
            </Link>
            <Link to="/my-licenses">
              <Button variant="ghost" size="sm" className="text-xs">Le mie licenze</Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Blocked account warning */}
        {isBlocked && (
          <div className="mb-6 p-4 rounded-lg border border-destructive bg-destructive/10 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
            <div>
              <p className="font-semibold text-destructive">Account bloccato</p>
              <p className="text-sm text-destructive/80">Il tuo account è stato bloccato per violazione delle policy di sicurezza. Contatta il supporto.</p>
            </div>
          </div>
        )}

        {/* Stripe Connect Onboarding Banner */}
        {!stripeStatus.loading && !stripeStatus.onboarding_complete && (
          <Card className="mb-6 border-primary/30 bg-primary/5">
            <CardContent className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <CreditCard className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <p className="font-semibold text-sm">
                    {stripeStatus.has_account ? "Completa la verifica Stripe" : "Collega il tuo account Stripe"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stripeStatus.has_account
                      ? "Completa il processo di verifica per iniziare a ricevere pagamenti."
                      : "Collega Stripe Connect per ricevere i pagamenti delle tue vendite direttamente sul tuo conto."}
                  </p>
                </div>
              </div>
              <Button size="sm" onClick={handleStripeOnboarding} disabled={stripeOnboarding}>
                {stripeOnboarding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    {stripeStatus.has_account ? "Completa" : "Collega Stripe"}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {stripeStatus.onboarding_complete && (
          <div className="mb-6 p-3 rounded-lg border border-primary/20 bg-primary/5 flex items-center gap-2 text-sm">
            <CheckCircle className="h-4 w-4 text-primary shrink-0" />
            <span className="text-muted-foreground">Stripe Connect attivo — I pagamenti vengono accreditati sul tuo conto.</span>
          </div>
        )}

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Dashboard Venditore</h1>
            <p className="text-sm text-muted-foreground mt-1">Gestisci i tuoi prodotti e monitora le vendite.</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="active:scale-[0.97] transition-transform">
                <Plus className="mr-2 h-4 w-4" /> Nuovo prodotto
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingProduct ? "Modifica prodotto" : "Nuovo prodotto"}</DialogTitle>
              </DialogHeader>
              <form className="space-y-4 mt-4" onSubmit={handleSave}>
                <div>
                  <Input placeholder="Nome prodotto" value={name} onChange={(e) => { setName(e.target.value); clearError("name"); }} required maxLength={100} />
                  {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
                </div>
                <div>
                  <textarea
                    placeholder="Descrizione"
                    value={description}
                    maxLength={2000}
                    onChange={(e) => { setDescription(e.target.value); clearError("description"); }}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[80px]"
                  />
                  {errors.description && <p className="mt-1 text-xs text-destructive">{errors.description}</p>}
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {(categories.length > 0
                    ? categories.map((c) => ({ value: c.slug, label: c.name }))
                    : CATEGORIES
                  ).map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <div className="flex items-start gap-2 rounded-md border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
                  <p>
                    Sono vietati: account condivisi o già creati, licenze "lifetime" di provenienza non documentata, chiavi OEM o volume vendute a privati, codici region-locked, crediti per scommesse, carte prepagate finanziarie, criptovalute. Sono ammessi solo codici ufficiali o provenienti da distributori autorizzati, con diritto di rivendita dimostrabile. Ogni prodotto è approvato manualmente prima della pubblicazione.
                  </p>
                </div>
                <div>
                  <Input type="number" step="0.01" min="0.01" max="10000" placeholder="Prezzo (EUR)" value={price} onChange={(e) => { setPrice(e.target.value); clearError("price"); }} required />
                  {errors.price && <p className="mt-1 text-xs text-destructive">{errors.price}</p>}
                </div>
                <fieldset className="space-y-3">
                  <legend className="text-sm font-medium mb-2">Consegna</legend>
                  <div className="flex gap-2">
                    <Button type="button" variant={deliveryType === "file" ? "default" : "outline"} onClick={() => { setDeliveryType("file"); setBillingModel("one_time"); }}>File / Software</Button>
                    <Button type="button" variant={deliveryType === "saas" ? "default" : "outline"} onClick={() => { setDeliveryType("saas"); setSelectedFile(null); }}>SaaS</Button>
                  </div>
                  {deliveryType === "saas" && <>
                    <label className="block text-sm">Modello di prezzo
                      <select aria-label="Modello di prezzo" value={billingModel} onChange={e => setBillingModel(e.target.value === "subscription" ? "subscription" : "one_time")} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3">
                        <option value="one_time">Acquisto singolo</option><option value="subscription">Abbonamento</option>
                      </select>
                    </label>
                    {billingModel === "subscription" && <label className="block text-sm">Periodicità
                      <select aria-label="Periodicità" value={billingInterval} onChange={e => setBillingInterval(e.target.value === "year" ? "year" : "month")} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3">
                        <option value="month">Mensile</option><option value="year">Annuale</option>
                      </select>
                    </label>}
                    <Input aria-label="URL HTTPS di attivazione" type="url" placeholder="URL HTTPS di attivazione" value={activationUrl} maxLength={2048} onChange={e => { setActivationUrl(e.target.value); clearError("activationUrl"); }} required />
                    {errors.activationUrl && <p className="text-xs text-destructive">{errors.activationUrl}</p>}
                    <textarea aria-label="Istruzioni di attivazione" placeholder="Istruzioni di attivazione" value={activationInstructions} maxLength={2000} onChange={e => setActivationInstructions(e.target.value)} className="min-h-[80px] w-full rounded-md border border-input bg-background p-3 text-sm" />
                    <p className="text-xs text-muted-foreground">Chiave StoreKey individuale per acquisto. Nessuna chiave master o credenziale API. L'attivazione del servizio esterno richiede la procedura del venditore. Pubblicazione dopo approvazione dello staff.</p>
                  </>}
                </fieldset>
                <div>
                  <p className="text-sm font-medium mb-2">Piattaforme</p>
                  <div className="flex flex-wrap gap-2">
                    {["android", "ios", "windows", "macos", "web"].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => togglePlatform(p)}
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                          platforms.includes(p)
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-border hover:border-primary/50"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  {errors.platforms && <p className="mt-1 text-xs text-destructive">{errors.platforms}</p>}
                </div>
                {/* File upload */}
                {deliveryType === "file" && <div>
                  <p className="text-sm font-medium mb-2">File applicazione</p>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 flex items-center gap-2 px-3 py-2 rounded-md border border-input bg-background text-sm cursor-pointer hover:border-primary/50 transition-colors">
                      <Upload className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground truncate">
                        {selectedFile ? selectedFile.name : "Seleziona file (.apk, .exe, .dmg, ...)"}
                      </span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        accept=".apk,.aab,.ipa,.xapk,.dmg,.pkg,.msi,.exe,.appx,.msix,.deb,.rpm,.snap,.flatpak,.AppImage,.zip,.tar.gz,.7z"
                      />
                    </label>
                  </div>
                  {selectedFile && (
                    <div className="flex items-center gap-2 mt-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">Il file verrà scansionato automaticamente per malware</p>
                    </div>
                  )}
                  {scanStatus === "scanning" && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                        <p className="text-xs text-primary">Scansione anti-malware in corso...</p>
                      </div>
                      <Progress value={scanProgress} className="h-1.5" />
                    </div>
                  )}
                  {scanStatus === "malware_detected" && (
                    <div className="mt-2 flex items-center gap-2 text-destructive">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <p className="text-xs font-semibold">Malware rilevato! Account bloccato.</p>
                    </div>
                  )}
                </div>}
                <Button type="submit" className="w-full" disabled={isBlocked || scanStatus === "scanning"}>
                  {scanStatus === "scanning" ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Scansione...</>
                  ) : editingProduct ? "Salva modifiche" : "Crea prodotto"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs value={tab} onValueChange={changeTab}>
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="overview"><BarChart3 className="mr-1.5 h-3.5 w-3.5" />Panoramica</TabsTrigger>
            <TabsTrigger value="products"><Package className="mr-1.5 h-3.5 w-3.5" />Prodotti</TabsTrigger>
            <TabsTrigger value="earnings"><Euro className="mr-1.5 h-3.5 w-3.5" />Guadagni</TabsTrigger>
            <TabsTrigger value="compliance"><ShieldCheck className="mr-1.5 h-3.5 w-3.5" />Conformità AI</TabsTrigger>
            <TabsTrigger value="security"><ShieldCheck className="mr-1.5 h-3.5 w-3.5" />Controlli di sicurezza</TabsTrigger>
          </TabsList>

          <TabsContent value="security" className="mt-6">
            <VendorSecurityChecks products={products} loading={loading}
              onEdit={id => { const product = products.find(p => p.id === id); if (product) openEdit(product); }}
              onCompliance={() => changeTab("compliance")} onPayments={() => changeTab("earnings")} />
          </TabsContent>

          <TabsContent value="compliance" className="mt-6">
            <ComplianceChecker />
          </TabsContent>

          <TabsContent value="earnings" className="mt-6">
            <VendorEarnings
              onboardingComplete={stripeStatus.onboarding_complete}
              onStartOnboarding={handleStripeOnboarding}
              onboardingLoading={stripeOnboarding}
            />
          </TabsContent>


          <TabsContent value="overview" className="mt-6">
            {/* Stats cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Prodotti</CardDescription>
                  <CardTitle className="text-3xl tabular-nums">{products.length}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{publishedCount} pubblicati</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Download totali</CardDescription>
                  <CardTitle className="text-3xl tabular-nums">{totalDownloads}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp className="h-3 w-3 text-green-600" /> +12% questo mese</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Ricavi (EUR)</CardDescription>
                  <CardTitle className="text-3xl tabular-nums flex items-center gap-1"><Euro className="h-5 w-5" />{totalRevenue.toFixed(2)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Commissione 10%</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Ordini</CardDescription>
                  <CardTitle className="text-3xl tabular-nums flex items-center gap-1"><ShoppingCart className="h-5 w-5" />0</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Questo mese</p>
                </CardContent>
              </Card>
            </div>

            {/* Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Vendite mensili</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mockChartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip />
                      <Bar dataKey="vendite" fill="hsl(220, 80%, 36%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <SellerPlans />
          </TabsContent>

          <TabsContent value="products" className="mt-6">
            {loading ? (
              <div className="text-center py-12 text-muted-foreground">Caricamento...</div>
            ) : products.length === 0 ? (
              <Card className="text-center py-16">
                <CardContent>
                  <Package className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Nessun prodotto</h3>
                  <p className="text-sm text-muted-foreground mb-6">Crea il tuo primo prodotto per iniziare a vendere.</p>
                  <Button onClick={() => setDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" /> Crea prodotto
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Prezzo</TableHead>
                      <TableHead>Stato</TableHead>
                      <TableHead>Piattaforme</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {CATEGORIES.find((c) => c.value === p.category)?.label || p.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="tabular-nums">€{p.price.toFixed(2)}{billingSuffix(p)}<p className="text-xs text-muted-foreground">{p.delivery_type === "saas" ? "SaaS" : "File"}</p></TableCell>
                        <TableCell>
                          <Badge
                            variant={p.status === "published" ? "default" : "secondary"}
                            className="text-xs cursor-pointer"
                            onClick={() => { if (p.delivery_type === "saas" && !p.billing_approved) { toast.info("In attesa di approvazione dello staff"); return; } handlePublish(p.id, p.status); }}
                          >
                            {p.status === "published" ? "Pubblicato" : p.delivery_type === "saas" && !p.billing_approved ? "In revisione" : "Bozza"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {p.platform?.map((pl) => (
                              <span key={pl} className="text-[10px] px-1.5 py-0.5 rounded bg-muted">{pl}</span>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(p.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
