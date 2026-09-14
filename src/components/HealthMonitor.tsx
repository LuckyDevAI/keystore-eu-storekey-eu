import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";

type Metric = {
  label: string;
  last24h: number;
  dailyAverage: number;
  /** Quante volte la media giornaliera deve essere superata per segnalare un'anomalia */
  factor: number;
  /** Soglia minima sotto la quale non si segnala nulla (evita falsi allarmi su numeri piccoli) */
  floor: number;
};

const HealthMonitor = () => {
  const [loading, setLoading] = useState(true);
  const [backendMs, setBackendMs] = useState<number | null>(null);
  const [backendOk, setBackendOk] = useState(true);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const countAudit = async (action: string, fromIso: string, toIso?: string) => {
    let query = supabase
      .from("audit_log")
      .select("id", { count: "exact", head: true })
      .eq("action", action)
      .gte("created_at", fromIso);
    if (toIso) query = query.lt("created_at", toIso);
    const { count } = await query;
    return count ?? 0;
  };

  const countOrders = async (fromIso: string, toIso?: string) => {
    let query = supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .gte("created_at", fromIso);
    if (toIso) query = query.lt("created_at", toIso);
    const { count } = await query;
    return count ?? 0;
  };

  const runCheck = async () => {
    setLoading(true);
    const now = Date.now();
    const day = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const week = new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString();

    const started = performance.now();
    const { error } = await supabase.from("categories").select("id").limit(1);
    setBackendMs(Math.round(performance.now() - started));
    setBackendOk(!error);

    const actions: { label: string; action: string; factor: number; floor: number }[] = [
      { label: "Tentativi di ritiro chiave", action: "license_claim_attempt", factor: 4, floor: 20 },
      { label: "Ritiri bloccati", action: "license_claim_blocked", factor: 3, floor: 5 },
      { label: "Licenze emesse", action: "license_issued", factor: 4, floor: 10 },
      { label: "Accessi area riservata", action: "admin_access", factor: 4, floor: 10 },
      { label: "Cambi di ruolo", action: "role_changed", factor: 3, floor: 3 },
    ];

    const results: Metric[] = [];
    for (const a of actions) {
      const [last24h, previous] = await Promise.all([
        countAudit(a.action, day),
        countAudit(a.action, week, day),
      ]);
      results.push({
        label: a.label,
        last24h,
        dailyAverage: previous / 7,
        factor: a.factor,
        floor: a.floor,
      });
    }

    const [ordersDay, ordersPrev] = await Promise.all([countOrders(day), countOrders(week, day)]);
    results.push({
      label: "Ordini",
      last24h: ordersDay,
      dailyAverage: ordersPrev / 7,
      factor: 5,
      floor: 10,
    });

    setMetrics(results);
    setCheckedAt(new Date());
    setLoading(false);
  };

  useEffect(() => {
    runCheck();
  }, []);

  const isAnomaly = (m: Metric) =>
    m.last24h >= m.floor && m.last24h > Math.max(m.dailyAverage * m.factor, m.floor);

  const anomalies = metrics.filter(isAnomaly);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Activity className="h-4 w-4" /> Monitoraggio e avvisi
          </h2>
          <p className="text-sm text-muted-foreground">
            Stato del servizio e confronto delle ultime 24 ore con la media dei 7 giorni precedenti.
            {checkedAt && ` Ultimo controllo: ${checkedAt.toLocaleTimeString("it-IT")}.`}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={runCheck} disabled={loading}>
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Ricontrolla
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Stato servizio</CardDescription>
            <CardTitle className="text-xl flex items-center gap-2">
              {backendOk ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" /> Operativo
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-destructive" /> Non raggiungibile
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {backendMs !== null ? `Risposta in ${backendMs} ms` : "Verifica in corso…"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Anomalie rilevate</CardDescription>
            <CardTitle className="text-xl flex items-center gap-2">
              {anomalies.length === 0 ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" /> Nessuna
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-destructive" /> {anomalies.length}
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {anomalies.length === 0
                ? "Traffico nella norma."
                : `Da controllare: ${anomalies.map((a) => a.label.toLowerCase()).join(", ")}.`}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Attività per tipo</CardTitle>
          <CardDescription>
            Un avviso compare quando il volume delle ultime 24 ore supera in modo netto la media
            recente.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {metrics.map((m) => {
            const alert = isAnomaly(m);
            return (
              <div
                key={m.label}
                className={`flex items-center justify-between gap-4 rounded-md border p-3 ${
                  alert ? "border-destructive/40 bg-destructive/5" : ""
                }`}
              >
                <div>
                  <p className="text-sm font-medium">{m.label}</p>
                  <p className="text-xs text-muted-foreground">
                    Media giornaliera recente: {m.dailyAverage.toFixed(1)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm tabular-nums font-semibold">{m.last24h}</span>
                  {alert ? (
                    <Badge variant="destructive">Anomalia</Badge>
                  ) : (
                    <Badge variant="secondary">Normale</Badge>
                  )}
                </div>
              </div>
            );
          })}
          {!loading && metrics.length === 0 && (
            <p className="text-sm text-muted-foreground">Nessun dato disponibile.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default HealthMonitor;
