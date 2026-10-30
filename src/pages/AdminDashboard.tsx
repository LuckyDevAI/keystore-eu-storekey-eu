import MarketingAgent from "@/components/MarketingAgent";
import SalesLeads from "@/components/SalesLeads";
import OnboardingManager from "@/components/OnboardingManager";
import CeoDashboard from "@/components/CeoDashboard";
import SocialPublisher from "@/components/SocialPublisher";
import ControlRoom from "@/components/ControlRoom";
import ComplianceCenter from "@/components/ComplianceCenter";
import { Megaphone } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminPayouts from "@/components/AdminPayouts";
import { AdminDirectory, AdminPayments } from "@/components/AdminDirectory";
import { adminStatistics, type AdminOrder } from "@/lib/admin-statistics";
import AgentsPage from "@/pages/AgentsPage";
import AuditLog from "@/components/AuditLog";
import HealthMonitor from "@/components/HealthMonitor";
import AdminSupportTickets from "@/components/AdminSupportTickets";
import { LifeBuoy } from "lucide-react";

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  BarChart3, Users, Package, LogOut, Home, ShieldCheck, CheckCircle, XCircle,
  TrendingUp, Euro, ShoppingCart, Eye, Shield, ShieldAlert, Ban, Unlock, ScrollText, Activity, MessageSquare, Store,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";

type Profile = {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
};

type UserRole = {
  user_id: string;
  role: string;
};

type Product = {
  delivery_type?: string;
  billing_model?: string;
  billing_interval?: string | null;
  activation_url?: string | null;
  activation_instructions?: string | null;
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  status: string;
  platform: string[] | null;
  vendor_id: string;
  download_count: number | null;
  created_at: string;
  file_scan_status?: string | null;
};

type MalwareScan = {
  id: string;
  file_name: string;
  file_size: number;
  file_hash: string | null;
  product_id: string | null;
  uploaded_by: string;
  scan_status: string;
  is_malware: boolean;
  threat_name: string | null;
  created_at: string;
  completed_at: string | null;
};

type BlockedAccount = {
  id: string;
  user_id: string;
  reason: string;
  blocked_at: string;
  blocked_by: string;
  is_active: boolean;
};

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  manager: "Manager",
  vendor: "Venditore",
  user: "Utente",
};

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-red-100 text-red-800 border-red-200",
  manager: "bg-amber-100 text-amber-800 border-amber-200",
  vendor: "bg-blue-100 text-blue-800 border-blue-200",
  user: "bg-gray-100 text-gray-800 border-gray-200",
};

const PIE_COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--muted-foreground))", "hsl(var(--destructive))"];

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "overview";
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [dataError, setDataError] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [malwareScans, setMalwareScans] = useState<MalwareScan[]>([]);
  const [blockedAccounts, setBlockedAccounts] = useState<BlockedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      checkAdminAccess();
    }
  }, [user]);

  const checkAdminAccess = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    const roles = data?.map((r) => r.role) || [];
    const hasAccess = roles.includes("admin") || roles.includes("manager");
    setIsAdmin(roles.includes("admin"));

    if (!hasAccess) {
      toast.error("Accesso non autorizzato");
      navigate("/dashboard");
      return;
    }

    // Audit trail: registra l'accesso allo staff area.
    await supabase.from("audit_log").insert({
      actor_id: user.id,
      action: "admin_access",
      target_type: "dashboard",
      details: { role: roles.includes("admin") ? "admin" : "manager" },
    });

    fetchAll();
  };

  const fetchAll = async () => {
    const [profilesRes, rolesRes, productsRes, scansRes, blockedRes, ordersRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("*"),
      supabase.from("products").select("*").order("created_at", { ascending: false }),
      supabase.from("malware_scans").select("*").order("created_at", { ascending: false }),
      supabase.from("blocked_accounts").select("*").order("blocked_at", { ascending: false }),
      supabase.from("orders").select("id,product_id,buyer_id,vendor_id,amount,commission,status,payout_status,paid_at,created_at").order("created_at", { ascending: false }),
    ]);

    setProfiles(profilesRes.data || []);
    setUserRoles(rolesRes.data || []);
    setProducts(productsRes.data || []);
    setMalwareScans(scansRes.data || []);
    setBlockedAccounts(blockedRes.data || []);
    setOrders(ordersRes.data || []);
    setDataError(Boolean(profilesRes.error || rolesRes.error || productsRes.error || ordersRes.error));
    setLoading(false);
  };

  const getUserRoles = (userId: string) => {
    return userRoles.filter((r) => r.user_id === userId).map((r) => r.role);
  };

  const handleApprove = async (productId: string) => {
    const { error } = await supabase.from("products").update({ status: "published" }).eq("id", productId);
    if (error) toast.error(error.message);
    else {
      toast.success("Prodotto approvato e pubblicato!");
      fetchAll();
      setSelectedProduct(null);
    }
  };

  const handleReject = async (productId: string) => {
    const { error } = await supabase.from("products").update({ status: "rejected" }).eq("id", productId);
    if (error) toast.error(error.message);
    else {
      toast.success("Prodotto rifiutato");
      fetchAll();
      setSelectedProduct(null);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (!isAdmin) {
      toast.error("Solo gli admin possono cambiare i ruoli");
      return;
    }

    // Delete existing roles and insert new one
    const { error: deleteErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
    if (deleteErr) {
      toast.error(deleteErr.message);
      return;
    }

    const { error: insertErr } = await supabase.from("user_roles").insert({
      user_id: userId,
      role: newRole as any,
    });
    if (insertErr) {
      toast.error(insertErr.message);
    } else {
      await supabase.from("audit_log").insert({
        actor_id: user?.id ?? null,
        action: "role_changed",
        target_type: "utente",
        target_id: userId,
        details: { new_role: newRole },
      });
      toast.success(`Ruolo aggiornato a ${ROLE_LABELS[newRole]}`);
      fetchAll();
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const handleUnblock = async (blockId: string, userId: string) => {
    const { error } = await supabase
      .from("blocked_accounts")
      .update({ is_active: false, unblocked_at: new Date().toISOString() })
      .eq("id", blockId);
    if (error) {
      toast.error(error.message);
      return;
    }
    // Restore products to draft
    await supabase.from("products").update({ status: "draft" }).eq("vendor_id", userId).eq("status", "suspended");
    toast.success("Account sbloccato!");
    fetchAll();
  };

  const activeBlocks = blockedAccounts.filter(b => b.is_active);
  const malwareDetections = malwareScans.filter(s => s.is_malware);

  const pendingProducts = products.filter((p) => p.status === "draft");
  const publishedProducts = products.filter((p) => p.status === "published");
  const totalDownloads = products.reduce((sum, p) => sum + (p.download_count || 0), 0);
  const statistics = adminStatistics(orders, profiles);

  const categoryData = [
    { name: "App", value: products.filter((p) => p.category === "app").length },
    { name: "Giochi", value: products.filter((p) => p.category === "game").length },
    { name: "Licenze", value: products.filter((p) => p.category === "license").length },
    { name: "Abbonamenti", value: products.filter((p) => p.category === "subscription").length },
  ].filter((d) => d.value > 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="notranslate min-h-screen bg-background" translate="no">
      <Seo title="Dashboard amministrazione | StoreKey.eu" description="Area riservata allo staff per approvare prodotti e gestire venditori." path="/admin" noindex />
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-4">
            <Logo />
            <Badge className="text-xs bg-red-100 text-red-800 border-red-200 hover:bg-red-100">
              <ShieldCheck className="mr-1 h-3 w-3" />
              {isAdmin ? "Admin" : "Manager"}
            </Badge>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <CartButton />
            <span className="text-sm text-muted-foreground hidden sm:inline">{user?.email}</span>
            <Link to="/">
              <Button variant="ghost" size="icon"><Home className="h-4 w-4" /></Button>
            </Link>
            <Button asChild variant="ghost" size="icon" title="Dashboard venditore"><Link to="/dashboard" aria-label="Dashboard venditore"><Store className="h-4 w-4" /></Link></Button>
            <Button asChild variant="outline" size="icon" title="Agente Capo"><Link to="?tab=qwen" aria-label="Agente Capo"><MessageSquare className="h-4 w-4" /></Link></Button>
            <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Esci" title="Esci">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto min-w-0 max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Dashboard {isAdmin ? "Admin" : "Manager"}</h1>
          <p className="text-sm text-muted-foreground mt-1">Gestione utenti, approvazione prodotti e statistiche globali.</p>
        </div>

        {dataError && <p role="alert" className="mb-4 text-sm text-destructive">Alcuni dati non sono disponibili. <Button variant="link" onClick={() => void fetchAll()}>Riprova</Button></p>}
        <Tabs value={activeTab} onValueChange={tab => setSearchParams(previous => { const next = new URLSearchParams(previous); next.set("tab", tab); return next; })}>
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="overview"><BarChart3 className="mr-1.5 h-3.5 w-3.5" />Statistiche</TabsTrigger>
            <TabsTrigger value="vendors"><Store className="mr-1.5 h-3.5 w-3.5" />Venditori</TabsTrigger>
            <TabsTrigger value="customers"><Users className="mr-1.5 h-3.5 w-3.5" />Clienti</TabsTrigger>
            <TabsTrigger value="payments"><Euro className="mr-1.5 h-3.5 w-3.5" />Pagamenti</TabsTrigger>
            <TabsTrigger value="qwen"><MessageSquare className="mr-1.5 h-3.5 w-3.5" />Agente Capo</TabsTrigger>
            <TabsTrigger value="marketing"><Megaphone className="mr-1.5 h-3.5 w-3.5" />Agente Marketing</TabsTrigger>
            <TabsTrigger value="leads"><Euro className="mr-1.5 h-3.5 w-3.5" />Pipeline Vendite</TabsTrigger>
            <TabsTrigger value="onboarding"><Users className="mr-1.5 h-3.5 w-3.5" />Onboarding AI</TabsTrigger>
            <TabsTrigger value="ceo"><Activity className="mr-1.5 h-3.5 w-3.5" />CEO Dashboard</TabsTrigger>
            <TabsTrigger value="publisher"><Megaphone className="mr-1.5 h-3.5 w-3.5" />Social Publisher</TabsTrigger>
            <TabsTrigger value="guardiano"><Shield className="mr-1.5 h-3.5 w-3.5" />Control Room</TabsTrigger>
            <TabsTrigger value="compliance"><ScrollText className="mr-1.5 h-3.5 w-3.5" />Compliance</TabsTrigger>
            <TabsTrigger value="approval"><Package className="mr-1.5 h-3.5 w-3.5" />Approvazione ({pendingProducts.length})</TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="users"><Users className="mr-1.5 h-3.5 w-3.5" />Utenti</TabsTrigger>
            )}
            <TabsTrigger value="payouts"><Euro className="mr-1.5 h-3.5 w-3.5" />Liquidazioni</TabsTrigger>
            <TabsTrigger value="security"><Shield className="mr-1.5 h-3.5 w-3.5" />Sicurezza ({activeBlocks.length})</TabsTrigger>
            <TabsTrigger value="audit"><ScrollText className="mr-1.5 h-3.5 w-3.5" />Registro</TabsTrigger>
            <TabsTrigger value="health"><Activity className="mr-1.5 h-3.5 w-3.5" />Monitoraggio</TabsTrigger>
            <TabsTrigger value="support"><LifeBuoy className="mr-1.5 h-3.5 w-3.5" />Assistenza</TabsTrigger>
          </TabsList>

          <TabsContent value="vendors" className="mt-6"><AdminDirectory kind="vendors" profiles={profiles} roles={userRoles} orders={orders} products={products} /></TabsContent>
          <TabsContent value="customers" className="mt-6"><AdminDirectory kind="customers" profiles={profiles} roles={userRoles} orders={orders} products={products} /></TabsContent>
          <TabsContent value="payments" className="mt-6"><AdminPayments orders={orders} profiles={profiles} products={products} /></TabsContent>
          <TabsContent value="qwen" className="mt-6"><AgentsPage embedded /></TabsContent>
          <TabsContent value="marketing" className="mt-6"><MarketingAgent /></TabsContent>
          <TabsContent value="leads" className="mt-6"><SalesLeads /></TabsContent>
          <TabsContent value="onboarding" className="mt-6"><OnboardingManager /></TabsContent>
          <TabsContent value="ceo" className="mt-6"><CeoDashboard /></TabsContent>
          <TabsContent value="publisher" className="mt-6"><SocialPublisher /></TabsContent>
          <TabsContent value="guardiano" className="mt-6"><ControlRoom /></TabsContent>
          <TabsContent value="compliance" className="mt-6"><ComplianceCenter /></TabsContent>

          <TabsContent value="support" className="mt-6">
            <AdminSupportTickets />
          </TabsContent>

          <TabsContent value="audit" className="mt-6">
            <AuditLog />
          </TabsContent>

          <TabsContent value="health" className="mt-6">
            <HealthMonitor />
          </TabsContent>

          <TabsContent value="payouts" className="mt-6">
            <AdminPayouts />
          </TabsContent>


          {/* OVERVIEW */}
          <TabsContent value="overview" className="mt-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Utenti totali</CardDescription>
                  <CardTitle className="text-3xl tabular-nums flex items-center gap-2">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    {profiles.length}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-600" /> Registrati
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Prodotti totali</CardDescription>
                  <CardTitle className="text-3xl tabular-nums flex items-center gap-2">
                    <Package className="h-5 w-5 text-muted-foreground" />
                    {products.length}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{publishedProducts.length} pubblicati, {pendingProducts.length} in attesa</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Download totali</CardDescription>
                  <CardTitle className="text-3xl tabular-nums">{totalDownloads.toLocaleString()}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-600" /> Su tutte le piattaforme
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Commissioni (EUR)</CardDescription>
                  <CardTitle className="text-3xl tabular-nums flex items-center gap-1">
                    <Euro className="h-5 w-5" />{statistics.commission.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <ShoppingCart className="h-3 w-3" /> {statistics.count} vendite completate
                  </p>
                </CardContent>
              </Card>
            </div>

            <p className="mb-6 text-sm text-muted-foreground">Vendite completate: <span className="font-semibold text-foreground">{statistics.revenue.toLocaleString("it-IT", { style: "currency", currency: "EUR" })}</span></p>
            <div className="grid min-w-0 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-lg">Attività mensile</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statistics.monthly}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="month" className="text-xs" />
                        <YAxis className="text-xs" />
                        <Tooltip />
                        <Bar dataKey="vendite" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Vendite" />
                        <Bar dataKey="utenti" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Nuovi utenti" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Categorie prodotti</CardTitle>
                </CardHeader>
                <CardContent>
                  {categoryData.length > 0 ? (
                    <div className="h-[240px] flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={categoryData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={4}
                            dataKey="value"
                            label={({ name, value }) => `${name}: ${value}`}
                          >
                            {categoryData.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">Nessun prodotto ancora</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* APPROVAL */}
          <TabsContent value="approval" className="mt-6">
            {pendingProducts.length === 0 ? (
              <Card className="text-center py-16">
                <CardContent>
                  <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Tutto approvato!</h3>
                  <p className="text-sm text-muted-foreground">Non ci sono prodotti in attesa di approvazione.</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Prodotto</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Prezzo</TableHead>
                      <TableHead>Piattaforme</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingProducts.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{p.name}</p>
                            <p className="text-xs text-muted-foreground truncate max-w-[200px]">{p.description}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">{p.category}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums">€{p.price.toFixed(2)}{p.billing_model === "subscription" ? p.billing_interval === "year" ? " / anno" : " / mese" : ""}<p className="text-xs text-muted-foreground">{p.delivery_type === "saas" ? "SaaS" : "File"}</p></TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {p.platform?.map((pl) => (
                              <span key={pl} className="text-[10px] px-1.5 py-0.5 rounded bg-muted">{pl}</span>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(p.created_at).toLocaleDateString("it-IT")}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedProduct(p)}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" className="h-8 w-8 bg-green-600 hover:bg-green-700" onClick={() => handleApprove(p.id)}>
                              <CheckCircle className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => handleReject(p.id)}>
                              <XCircle className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}

            {/* All products overview */}
            <h3 className="text-lg font-semibold mt-10 mb-4">Tutti i prodotti</h3>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Prodotto</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Prezzo</TableHead>
                    <TableHead>Stato</TableHead>
                    <TableHead>Download</TableHead>
                    <TableHead className="text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Nessun prodotto nel sistema
                      </TableCell>
                    </TableRow>
                  ) : (
                    products.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{p.category}</Badge></TableCell>
                        <TableCell className="tabular-nums">€{p.price.toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge
                            variant={p.status === "published" ? "default" : p.status === "rejected" ? "destructive" : "secondary"}
                            className="text-xs"
                          >
                            {p.status === "published" ? "Pubblicato" : p.status === "rejected" ? "Rifiutato" : "Bozza"}
                          </Badge>
                        </TableCell>
                        <TableCell className="tabular-nums">{p.download_count || 0}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            {p.status !== "published" && (
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleApprove(p.id)}>
                                Approva
                              </Button>
                            )}
                            {p.status === "published" && (
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleReject(p.id)}>
                                Sospendi
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          {/* USERS (admin only) */}
          {isAdmin && (
            <TabsContent value="users" className="mt-6">
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Utente</TableHead>
                      <TableHead>Ruolo</TableHead>
                      <TableHead>Data registrazione</TableHead>
                      <TableHead className="text-right">Cambia ruolo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profiles.map((p) => {
                      const roles = getUserRoles(p.user_id);
                      const currentRole = roles[0] || "user";
                      return (
                        <TableRow key={p.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                                {(p.display_name || "?")[0].toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium">{p.display_name || "Senza nome"}</p>
                                <p className="text-xs text-muted-foreground">{p.user_id.slice(0, 8)}...</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {roles.map((r) => (
                                <span key={r} className={`text-xs px-2 py-0.5 rounded-full border ${ROLE_COLORS[r] || ROLE_COLORS.user}`}>
                                  {ROLE_LABELS[r] || r}
                                </span>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(p.created_at).toLocaleDateString("it-IT")}
                          </TableCell>
                          <TableCell className="text-right">
                            <Select
                              value={currentRole}
                              onValueChange={(val) => handleRoleChange(p.user_id, val)}
                            >
                              <SelectTrigger className="w-[140px] h-8 text-xs ml-auto">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="manager">Manager</SelectItem>
                                <SelectItem value="vendor">Venditore</SelectItem>
                                <SelectItem value="user">Utente</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          )}

          {/* SECURITY */}
          <TabsContent value="security" className="mt-6">
            <div className="grid sm:grid-cols-3 gap-4 mb-8">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Scansioni totali</CardDescription>
                  <CardTitle className="text-3xl tabular-nums">{malwareScans.length}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{malwareScans.filter(s => s.scan_status === "completed").length} completate</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Malware rilevati</CardDescription>
                  <CardTitle className="text-3xl tabular-nums text-destructive flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5" />
                    {malwareDetections.length}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">File infetti bloccati</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Account bloccati</CardDescription>
                  <CardTitle className="text-3xl tabular-nums text-destructive flex items-center gap-2">
                    <Ban className="h-5 w-5" />
                    {activeBlocks.length}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Attualmente bloccati</p>
                </CardContent>
              </Card>
            </div>

            {/* Blocked accounts */}
            <h3 className="text-lg font-semibold mb-4">Account bloccati</h3>
            {activeBlocks.length === 0 ? (
              <Card className="text-center py-12 mb-8">
                <CardContent>
                  <ShieldCheck className="h-10 w-10 mx-auto text-green-500 mb-3" />
                  <p className="text-sm text-muted-foreground">Nessun account bloccato</p>
                </CardContent>
              </Card>
            ) : (
              <Card className="mb-8">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Utente</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Data blocco</TableHead>
                      <TableHead>Bloccato da</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeBlocks.map((b) => {
                      const profile = profiles.find(p => p.user_id === b.user_id);
                      return (
                        <TableRow key={b.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center text-sm font-semibold text-destructive">
                                {(profile?.display_name || "?")[0].toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{profile?.display_name || "Sconosciuto"}</p>
                                <p className="text-xs text-muted-foreground">{b.user_id.slice(0, 8)}...</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[300px]">
                            <p className="text-sm truncate">{b.reason}</p>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(b.blocked_at).toLocaleString("it-IT")}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{b.blocked_by}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {isAdmin && (
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleUnblock(b.id, b.user_id)}>
                                <Unlock className="mr-1 h-3 w-3" /> Sblocca
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>
            )}

            {/* Recent scans */}
            <h3 className="text-lg font-semibold mb-4">Scansioni recenti</h3>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File</TableHead>
                    <TableHead>Dimensione</TableHead>
                    <TableHead>Stato</TableHead>
                    <TableHead>Risultato</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {malwareScans.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Nessuna scansione effettuata
                      </TableCell>
                    </TableRow>
                  ) : (
                    malwareScans.slice(0, 50).map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium text-sm">{s.file_name}</TableCell>
                        <TableCell className="text-sm tabular-nums">{(s.file_size / 1024 / 1024).toFixed(2)} MB</TableCell>
                        <TableCell>
                          <Badge variant={s.scan_status === "completed" ? "default" : "secondary"} className="text-xs">
                            {s.scan_status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {s.is_malware ? (
                            <div className="flex items-center gap-1 text-destructive">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              <span className="text-xs font-semibold">{s.threat_name || "Malware"}</span>
                            </div>
                          ) : s.scan_status === "completed" ? (
                            <div className="flex items-center gap-1 text-green-600">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span className="text-xs">Pulito</span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">In attesa</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(s.created_at).toLocaleString("it-IT")}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Product detail dialog */}
      <Dialog open={!!selectedProduct} onOpenChange={(o) => !o && setSelectedProduct(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedProduct?.name}</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <div className="space-y-4 mt-2">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Descrizione</p>
                <p className="text-sm mt-1">{selectedProduct.description || "Nessuna descrizione"}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Categoria</p>
                  <p className="text-sm mt-1">{selectedProduct.category}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Prezzo</p>
                  <p className="text-sm mt-1 tabular-nums">€{selectedProduct.price.toFixed(2)}{selectedProduct.billing_model === "subscription" ? selectedProduct.billing_interval === "year" ? " / anno" : " / mese" : ""}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Piattaforme</p>
                  <div className="flex gap-1 mt-1">
                    {selectedProduct.platform?.map((pl) => (
                      <span key={pl} className="text-xs px-1.5 py-0.5 rounded bg-muted">{pl}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Data</p>
                  <p className="text-sm mt-1">{new Date(selectedProduct.created_at).toLocaleDateString("it-IT")}</p>
                </div>
              </div>
              {selectedProduct.delivery_type === "saas" && <section className="space-y-2 text-sm border-t border-border pt-3">
                <p className="font-medium">Attivazione SaaS</p>
                <p className="break-all">{selectedProduct.activation_url}</p>
                <p className="whitespace-pre-wrap">{selectedProduct.activation_instructions}</p>
              </section>}
              <div className="flex gap-3 pt-4">
                <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={() => handleApprove(selectedProduct.id)}>
                  <CheckCircle className="mr-2 h-4 w-4" /> Approva
                </Button>
                <Button variant="destructive" className="flex-1" onClick={() => handleReject(selectedProduct.id)}>
                  <XCircle className="mr-2 h-4 w-4" /> Rifiuta
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
