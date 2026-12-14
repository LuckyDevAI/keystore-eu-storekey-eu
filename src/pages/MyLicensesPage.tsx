import { LICENSE_COLUMNS, fetchLicenseKeys } from "@/lib/licenseKeys";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Key, RefreshCw, RotateCcw, Home, LogOut, Copy, CheckCircle, XCircle,
  Clock, AlertTriangle, Monitor, History,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import SubscriptionDetails from "@/components/SubscriptionDetails";
import { effectiveLicenseStatus } from "@/lib/billing";
import type { Tables } from "@/integrations/supabase/types";

type License = {
  subscription_id: string | null;
  billing_blocked: boolean;
  id: string;
  license_key: string;
  license_type: string;
  status: string;
  activated_at: string | null;
  expires_at: string | null;
  suspended_at: string | null;
  reactivated_at: string | null;
  max_activations: number | null;
  current_activations: number | null;
  device_ids: string[] | null;
  notes: string | null;
  created_at: string;
  product_id: string;
  vendor_id: string;
  buyer_id: string;
};

type Product = {
  activation_url: string | null;
  activation_instructions: string | null;
  delivery_type: string;
  id: string;
  name: string;
  category: string;
  icon_url: string | null;
};

type ActivityLog = {
  id: string;
  action: string;
  device_id: string | null;
  notes: string | null;
  created_at: string;
};

const STATUS_CONFIG: Record<string, { label: string; icon: typeof CheckCircle; color: string }> = {
  active: { label: "Attiva", icon: CheckCircle, color: "bg-green-100 text-green-800 border-green-200" },
  expired: { label: "Scaduta", icon: Clock, color: "bg-orange-100 text-orange-800 border-orange-200" },
  suspended: { label: "Sospesa", icon: AlertTriangle, color: "bg-amber-100 text-amber-800 border-amber-200" },
  revoked: { label: "Revocata", icon: XCircle, color: "bg-red-100 text-red-800 border-red-200" },
};

const ACTION_LABELS: Record<string, string> = {
  activated: "Attivata",
  suspended: "Sospesa",
  restored: "Ripristinata",
  reactivated: "Riattivata",
  expired: "Scaduta",
  revoked: "Revocata",
};

export default function MyLicensesPage() {
  const { user, signOut } = useAuth();
  const { isVendor } = useUserRole();
  const navigate = useNavigate();
  const [licenses, setLicenses] = useState<License[]>([]);
  const [products, setProducts] = useState<Record<string, Product>>({});
  const [loading, setLoading] = useState(true);
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null);
  const [activityLog, setActivityLog] = useState<ActivityLog[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [subscriptions, setSubscriptions] = useState<Record<string, Tables<"subscriptions">>>({});

  useEffect(() => {
    if (!user) return;
    fetchLicenses();
    const interval = window.setInterval(fetchLicenses, 60_000);
    const refresh = () => fetchLicenses();
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, [user]);

  const fetchLicenses = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("licenses")
      .select(LICENSE_COLUMNS)
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Errore nel caricamento licenze");
      setLoading(false);
      return;
    }

    const keys = await fetchLicenseKeys();
    const licenseList = (data || []).map(l => ({ ...l, license_key: keys[l.id] ?? "", status: effectiveLicenseStatus(l) }));
    setLicenses(licenseList);
    const { data: subs } = await supabase.from("subscriptions").select("*").eq("buyer_id", user.id);
    setSubscriptions(Object.fromEntries((subs ?? []).map(s => [s.id, s])));

    // Fetch product names
    const productIds = [...new Set(licenseList.map((l) => l.product_id))];
    if (productIds.length > 0) {
      const { data: prods } = await supabase
        .from("products")
        .select("id, name, category, icon_url, delivery_type, activation_url, activation_instructions")
        .in("id", productIds);
      const map: Record<string, Product> = {};
      prods?.forEach((p) => { map[p.id] = p; });
      setProducts(map);
    }
    setLoading(false);
  };

  const fetchActivity = async (licenseId: string) => {
    const { data } = await supabase
      .from("license_activity")
      .select("*")
      .eq("license_id", licenseId)
      .order("created_at", { ascending: false });
    setActivityLog(data || []);
  };

  const openDetail = (license: License) => {
    setSelectedLicense(license);
    fetchActivity(license.id);
  };

  const handleRestore = async (license: License) => {
    if (!user) return;
    if (license.subscription_id) { toast.error("Contatta l'assistenza per le licenze sospese"); return; }
    setActionLoading(license.id);

    const { error } = await supabase
      .from("licenses")
      .update({
        status: "active",
        reactivated_at: new Date().toISOString(),
        suspended_at: null,
      })
      .eq("id", license.id);

    if (error) {
      toast.error(error.message);
    } else {
      await supabase.from("license_activity").insert({
        license_id: license.id,
        action: "restored",
        performed_by: user.id,
        notes: "Licenza ripristinata dall'utente",
      });
      toast.success("Licenza ripristinata!");
      fetchLicenses();
      if (selectedLicense?.id === license.id) {
        setSelectedLicense({ ...license, status: "active" });
        fetchActivity(license.id);
      }
    }
    setActionLoading(null);
  };

  const handleReactivate = async (license: License) => {
    if (!user) return;
    if (license.license_type === "subscription") { toast.info("Gestisci il pagamento dell'abbonamento: la scadenza viene aggiornata solo dopo il pagamento"); return; }
    setActionLoading(license.id);

    const { error } = await supabase
      .from("licenses")
      .update({
        status: "active",
        reactivated_at: new Date().toISOString(),
        suspended_at: null,
      })
      .eq("id", license.id);

    if (error) {
      toast.error(error.message);
    } else {
      await supabase.from("license_activity").insert({
        license_id: license.id,
        action: "reactivated",
        performed_by: user.id,
        notes: "Licenza riattivata",
      });
      toast.success("Licenza riattivata!");
      fetchLicenses();
      if (selectedLicense?.id === license.id) {
        fetchActivity(license.id);
      }
    }
    setActionLoading(null);
  };

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.success("Chiave copiata!");
  };

  const activeLicenses = licenses.filter((l) => l.status === "active");
  const inactiveLicenses = licenses.filter((l) => l.status !== "active");

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Le mie licenze | StoreKey.eu" description="Area riservata: consulta e scarica le licenze e i prodotti che hai acquistato." path="/my-licenses" noindex />
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <Badge variant="secondary" className="text-xs">
              <Key className="mr-1 h-3 w-3" /> Le mie licenze
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <CartButton />
            {isVendor && (
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="text-xs">Dashboard venditore</Button>
              </Link>
            )}
            <Link to="/">
              <Button variant="ghost" size="icon"><Home className="h-4 w-4" /></Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Le mie licenze e abbonamenti</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestisci, ripristina e riattiva le tue licenze software e abbonamenti.
          </p>
        </div>

        {/* Summary cards */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Licenze attive</CardDescription>
              <CardTitle className="text-3xl tabular-nums text-green-700">{activeLicenses.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Sospese / Scadute</CardDescription>
              <CardTitle className="text-3xl tabular-nums text-amber-600">{inactiveLicenses.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Totale acquistate</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{licenses.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {licenses.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent>
              <Key className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nessuna licenza</h3>
              <p className="text-sm text-muted-foreground mb-6">Non hai ancora acquistato licenze o abbonamenti.</p>
              <Link to="/store">
                <Button>Esplora lo store</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Prodotto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Chiave</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Scadenza</TableHead>
                  <TableHead>Attivazioni</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {licenses.map((l) => {
                  const product = products[l.product_id];
                  const statusConf = STATUS_CONFIG[l.status] || STATUS_CONFIG.active;
                  const StatusIcon = statusConf.icon;
                  const canRestore = !l.subscription_id && l.status === "suspended";
                  const canReactivate = l.license_type !== "subscription" && (l.status === "expired" || l.status === "revoked");

                  return (
                    <TableRow key={l.id}>
                      <TableCell>
                        <button onClick={() => openDetail(l)} className="text-left hover:underline">
                          <p className="font-medium">{product?.name || "Prodotto"}</p>
                          <p className="text-xs text-muted-foreground">{product?.category}</p>
                        </button>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {l.license_type === "subscription" ? "Abbonamento" : "Licenza"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">
                            {l.license_key ? `${l.license_key.slice(0, 8)}...` : "Non disponibile"}
                          </code>
                          <button onClick={() => copyKey(l.license_key)} disabled={!l.license_key} className="text-muted-foreground hover:text-foreground transition-colors">
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${statusConf.color}`}>
                          <StatusIcon className="h-3 w-3" />
                          {statusConf.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {l.expires_at
                          ? new Date(l.expires_at).toLocaleDateString("it-IT")
                          : "Perpetua"}
                      </TableCell>
                      <TableCell className="tabular-nums text-sm">
                        {l.current_activations || 0}/{l.max_activations || 1}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {canRestore && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={actionLoading === l.id}
                              onClick={() => handleRestore(l)}
                            >
                              <RotateCcw className="mr-1 h-3 w-3" />
                              Ripristina
                            </Button>
                          )}
                          {canReactivate && (
                            <Button
                              size="sm"
                              className="h-7 text-xs"
                              disabled={actionLoading === l.id}
                              onClick={() => handleReactivate(l)}
                            >
                              <RefreshCw className="mr-1 h-3 w-3" />
                              Riattiva
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs"
                            onClick={() => openDetail(l)}
                          >
                            Dettagli
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </main>

      {/* Detail dialog */}
      <Dialog open={!!selectedLicense} onOpenChange={(o) => !o && setSelectedLicense(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              {products[selectedLicense?.product_id || ""]?.name || "Licenza"}
            </DialogTitle>
          </DialogHeader>
          {selectedLicense && (() => {
            const statusConf = STATUS_CONFIG[selectedLicense.status] || STATUS_CONFIG.active;
            const StatusIcon = statusConf.icon;
            const canRestore = !selectedLicense.subscription_id && selectedLicense.status === "suspended";
            const canReactivate = selectedLicense.license_type !== "subscription" && (selectedLicense.status === "expired" || selectedLicense.status === "revoked");

            return (
              <div className="space-y-5 mt-2">
                {/* Status banner */}
                <div className={`flex items-center gap-2 p-3 rounded-lg border ${statusConf.color}`}>
                  <StatusIcon className="h-4 w-4" />
                  <span className="font-medium text-sm">{statusConf.label}</span>
                  {selectedLicense.reactivated_at && (
                    <span className="text-xs ml-auto">
                      Riattivata il {new Date(selectedLicense.reactivated_at).toLocaleDateString("it-IT")}
                    </span>
                  )}
                </div>

                {/* License key */}
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Chiave di licenza</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-sm bg-muted px-3 py-2 rounded font-mono break-all">
                      {selectedLicense.license_key || "Chiave non disponibile: licenza non attiva"}
                    </code>
                    <Button size="icon" variant="outline" className="h-9 w-9 shrink-0" onClick={() => copyKey(selectedLicense.license_key)} disabled={!selectedLicense.license_key}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Details grid */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Tipo</p>
                    <p className="font-medium mt-0.5">
                      {selectedLicense.license_type === "subscription" ? "Abbonamento" : "Licenza perpetua"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Scadenza</p>
                    <p className="font-medium mt-0.5">
                      {selectedLicense.expires_at
                        ? new Date(selectedLicense.expires_at).toLocaleDateString("it-IT")
                        : "Nessuna (perpetua)"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Attivazioni</p>
                    <p className="font-medium mt-0.5 flex items-center gap-1">
                      <Monitor className="h-3.5 w-3.5" />
                      {selectedLicense.current_activations || 0} / {selectedLicense.max_activations || 1}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Data acquisto</p>
                    <p className="font-medium mt-0.5">
                      {new Date(selectedLicense.created_at).toLocaleDateString("it-IT")}
                    </p>
                  </div>
                </div>

                {selectedLicense.subscription_id && subscriptions[selectedLicense.subscription_id] && <SubscriptionDetails subscription={subscriptions[selectedLicense.subscription_id]} />}
                {selectedLicense.status === "active" && products[selectedLicense.product_id]?.delivery_type === "saas" && <section className="space-y-2 border-t border-border pt-4 text-sm">
                  <p className="font-medium">Attivazione del servizio</p>
                  <Button asChild variant="outline"><a href={products[selectedLicense.product_id]?.activation_url ?? undefined} target="_blank" rel="noopener noreferrer">Apri il servizio</a></Button>
                  <p className="whitespace-pre-wrap">{products[selectedLicense.product_id]?.activation_instructions}</p>
                </section>}
                {/* Devices */}
                {selectedLicense.device_ids && selectedLicense.device_ids.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Dispositivi attivati</p>
                    <div className="space-y-1">
                      {selectedLicense.device_ids.map((d, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm bg-muted px-3 py-1.5 rounded">
                          <Monitor className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-mono text-xs">{d}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Activity log */}
                {activityLog.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-1">
                      <History className="h-3.5 w-3.5" /> Cronologia attività
                    </p>
                    <div className="space-y-2 max-h-[160px] overflow-y-auto">
                      {activityLog.map((a) => (
                        <div key={a.id} className="flex items-start gap-2 text-xs border-l-2 border-border pl-3 py-1">
                          <div className="flex-1">
                            <span className="font-medium">{ACTION_LABELS[a.action] || a.action}</span>
                            {a.notes && <p className="text-muted-foreground mt-0.5">{a.notes}</p>}
                          </div>
                          <span className="text-muted-foreground shrink-0">
                            {new Date(a.created_at).toLocaleDateString("it-IT")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                {(canRestore || canReactivate) && (
                  <div className="flex gap-3 pt-2">
                    {canRestore && (
                      <Button
                        className="flex-1"
                        variant="outline"
                        disabled={actionLoading === selectedLicense.id}
                        onClick={() => handleRestore(selectedLicense)}
                      >
                        <RotateCcw className="mr-2 h-4 w-4" /> Ripristina licenza
                      </Button>
                    )}
                    {canReactivate && (
                      <Button
                        className="flex-1"
                        disabled={actionLoading === selectedLicense.id}
                        onClick={() => handleReactivate(selectedLicense)}
                      >
                        <RefreshCw className="mr-2 h-4 w-4" /> Riattiva
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
