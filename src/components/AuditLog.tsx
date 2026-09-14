import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { ScrollText } from "lucide-react";

type Entry = {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: unknown;
  created_at: string;
};

const ACTION_LABELS: Record<string, string> = {
  admin_access: "Accesso area riservata",
  role_changed: "Ruolo modificato",
  license_issued: "Licenza emessa",
  license_claim_attempt: "Tentativo di ritiro chiave",
  license_claimed: "Chiave ritirata",
  license_claim_blocked: "Ritiro bloccato (troppi tentativi)",
};

const ACTION_STYLES: Record<string, string> = {
  license_claim_blocked: "bg-destructive/10 text-destructive border-destructive/20",
  role_changed: "bg-amber-100 text-amber-800 border-amber-200",
};

export default function AuditLog() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }) => {
        setEntries((data as Entry[]) ?? []);
        setLoading(false);
      });
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ScrollText className="h-4 w-4" /> Registro attività
        </CardTitle>
        <CardDescription>
          Accessi all'area riservata, cambi di ruolo, licenze emesse e ritiri delle chiavi.
          Le voci non possono essere modificate né cancellate.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Caricamento...</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nessuna attività registrata finora.</p>
        ) : (
          <div className="divide-y">
            {entries.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <Badge variant="outline" className={ACTION_STYLES[e.action] ?? ""}>
                    {ACTION_LABELS[e.action] ?? e.action}
                  </Badge>
                  <p className="mt-1 text-xs text-muted-foreground break-all">
                    {e.target_type ? `${e.target_type} ` : ""}
                    {e.target_id ?? ""}
                    {e.actor_id ? ` · utente ${e.actor_id.slice(0, 8)}` : ""}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {new Date(e.created_at).toLocaleString("it-IT")}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
