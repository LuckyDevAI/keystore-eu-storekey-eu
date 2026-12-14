import { LICENSE_COLUMNS, fetchLicenseKeys } from "@/lib/licenseKeys";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Key, CheckCircle, XCircle, Clock, AlertTriangle, RefreshCw, Ban, RotateCcw, Home, LogOut,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

type License = {
  id: string;
  license_key: string;
  license_type: string;
  status: string;
  buyer_id: string;
  vendor_id: string;
  product_id: string;
  expires_at: string | null;
  max_activations: number | null;
  current_activations: number | null;
  created_at: string;
};

type Product = { id: string; name: string };

const STATUS_CONFIG: Record<string, { label: string; icon: typeof CheckCircle; color: string }> = {
  active: { label: "Attiva", icon: CheckCircle, color: "bg-green-100 text-green-800 border-green-200" },
  expired: { label: "Scaduta", icon: Clock, color: "bg-orange-100 text-orange-800 border-orange-200" },
  suspended: { label: "Sospesa", icon: AlertTriangle, color: "bg-amber-100 text-amber-800 border-amber-200" },
  revoked: { label: "Revocata", icon: XCircle, color: "bg-red-100 text-red-800 border-red-200" },
};

export default function VendorLicensesPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [licenses, setLicenses] = useState<License[]>([]);
  const [products, setProducts] = useState<Record<string, Product>>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (user) fetchLicenses();
  }, [user]);

  const fetchLicenses = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("licenses")
      .select(LICENSE_COLUMNS)
      .eq("vendor_id", user.id)
      .order("created_at", { ascending: false });

    if (error) { toast.error("Errore"); setLoading(false); return; }

    const keys = await fetchLicenseKeys();
    const list = (data || []).map((l) => ({ ...l, license_key: keys[l.id] ?? "" }));
    setLicenses(list);

    const pids = [...new Set(list.map((l) => l.product_id))];
    if (pids.length > 0) {
      const { data: prods } = await supabase.from("products").select("id, name").in("id", pids);
      const map: Record<string, Product> = {};
      prods?.forEach((p) => { map[p.id] = p; });
      setProducts(map);
    }
    setLoading(false);
  };

  const updateStatus = async (license: License, newStatus: string, action: string, note: string) => {
    if (!user) return;
    if (license.license_type === "subscription" && newStatus === "active" && license.expires_at && new Date(license.expires_at).getTime() <= Date.now()) { toast.error("Il rinnovo richiede un pagamento confermato"); return; }
    setActionLoading(license.id);

    const updates: TablesUpdate<"licenses"> = { status: newStatus };
    if (newStatus === "suspended") updates.suspended_at = new Date().toISOString();
    if (newStatus === "active") {
      updates.reactivated_at = new Date().toISOString();
      updates.suspended_at = null;
    }

    const { error } = await supabase.from("licenses").update(updates).eq("id", license.id);
    if (error) {
      toast.error(error.message);
    } else {
      await supabase.from("license_activity").insert({
        license_id: license.id,
        action,
        performed_by: user.id,
        notes: note,
      });
      toast.success(note);
      fetchLicenses();
    }
    setActionLoading(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Licenze vendute | StoreKey.eu" description="Area riservata: gestisci le licenze emesse per i tuoi prodotti." path="/dashboard/licenses" noindex />
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <Badge variant="secondary" className="text-xs">Gestione licenze vendute</Badge>
          </div>
          <div className="flex items-center gap-3">
            <CartButton />
            <Link to="/dashboard"><Button variant="ghost" size="sm" className="text-xs">Dashboard</Button></Link>
            <Link to="/"><Button variant="ghost" size="icon"><Home className="h-4 w-4" /></Button></Link>
            <Button variant="ghost" size="icon" onClick={async () => { await signOut(); navigate("/"); }}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Licenze e abbonamenti venduti</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestisci lo stato delle licenze dei tuoi clienti: sospendi, ripristina o riattiva.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Caricamento...</div>
        ) : licenses.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent>
              <Key className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nessuna licenza venduta</h3>
              <p className="text-sm text-muted-foreground">Le licenze appariranno qui quando i clienti acquistano i tuoi prodotti.</p>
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
                  const sc = STATUS_CONFIG[l.status] || STATUS_CONFIG.active;
                  const Icon = sc.icon;

                  return (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">{product?.name || "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {l.license_type === "subscription" ? "Abbonamento" : "Licenza"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{l.license_key.slice(0, 8)}...</code>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${sc.color}`}>
                          <Icon className="h-3 w-3" />{sc.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {l.expires_at ? new Date(l.expires_at).toLocaleDateString("it-IT") : "Perpetua"}
                      </TableCell>
                      <TableCell className="tabular-nums text-sm">
                        {l.current_activations || 0}/{l.max_activations || 1}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {l.status === "active" && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" disabled={actionLoading === l.id}
                              onClick={() => updateStatus(l, "suspended", "suspended", "Licenza sospesa dal venditore")}>
                              <Ban className="mr-1 h-3 w-3" />Sospendi
                            </Button>
                          )}
                          {l.status === "suspended" && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" disabled={actionLoading === l.id}
                              onClick={() => updateStatus(l, "active", "restored", "Licenza ripristinata dal venditore")}>
                              <RotateCcw className="mr-1 h-3 w-3" />Ripristina
                            </Button>
                          )}
                          {(l.status === "expired" || l.status === "revoked") && (
                            <Button size="sm" className="h-7 text-xs" disabled={actionLoading === l.id}
                              onClick={() => updateStatus(l, "active", "reactivated", "Licenza riattivata dal venditore")}>
                              <RefreshCw className="mr-1 h-3 w-3" />Riattiva
                            </Button>
                          )}
                          {l.status === "active" && (
                            <Button size="sm" variant="destructive" className="h-7 text-xs" disabled={actionLoading === l.id}
                              onClick={() => updateStatus(l, "revoked", "revoked", "Licenza revocata dal venditore")}>
                              <XCircle className="mr-1 h-3 w-3" />Revoca
                            </Button>
                          )}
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
    </div>
  );
}
