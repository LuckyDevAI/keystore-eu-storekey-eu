import { createClient } from "npm:@supabase/supabase-js@2.99.3";
import { createOpenAICompatible } from "npm:@ai-sdk/openai-compatible@3.0.79";
import { generateText } from "npm:ai@7.0.113";

// Local CORS avoids unsupported SDK subpath exports in edge runtimes.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
type Sev = "ok" | "warn" | "critical";
type Check = { nome: string; severita: Sev; dettaglio: string; dati?: Record<string, unknown> };
const AGENTI = ["agent-router", "agente-marketing", "agente-onboarding", "agente-analista", "agente-publisher"];
const QWEN_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    let userId: string | null = null;
    const cronHeader = req.headers.get("x-cron-secret");
    if (cronHeader) {
      const { data: s } = await db.from("cron_secrets").select("secret").eq("name", "agente-guardiano").maybeSingle();
      if (!s?.secret || s.secret !== cronHeader) return json({ error: "Non autorizzato" }, 401);
    } else {
      const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
      if (!token) return json({ error: "Accedi per usare il Guardiano" }, 401);
      const { data: { user } } = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!).auth.getUser(token);
      if (!user) return json({ error: "Accedi per usare il Guardiano" }, 401);
      const { data: roles } = await db.from("user_roles").select("role").eq("user_id", user.id);
      if (!roles?.some((r) => r.role === "admin" || r.role === "manager")) return json({ error: "Riservato ad admin e manager" }, 403);
      userId = user.id;
    }
    const key = Deno.env.get("QWEN_API_KEY");

    const { data: settings } = await db.from("system_settings").select("chiave,valore");
    const cfg = Object.fromEntries((settings ?? []).map((s) => [s.chiave, Number(s.valore)]));
    const budget = cfg.budget_mensile_eur ?? 10, costo = cfg.costo_medio_chiamata_eur ?? 0.003, soglia = cfg.soglia_ore_coda ?? 6;

    const uptime = async (): Promise<Check> => {
      const res = await Promise.all(AGENTI.map(async (f) => {
        const t = Date.now();
        try {
          const r = await fetch(`${url}/functions/v1/${f}`, { method: "OPTIONS", signal: AbortSignal.timeout(8000) });
          await r.body?.cancel();
          return { funzione: f, attiva: r.status < 500, ms: Date.now() - t };
        } catch { return { funzione: f, attiva: false, ms: Date.now() - t }; }
      }));
      const giu = res.filter((r) => !r.attiva);
      return { nome: "uptime", severita: giu.length === 0 ? "ok" : giu.length >= 2 ? "critical" : "warn",
        dettaglio: giu.length ? `Non rispondono: ${giu.map((g) => g.funzione).join(", ")}` : `Tutti i ${AGENTI.length} agenti rispondono`, dati: { funzioni: res } };
    };
    const coda = async (): Promise<Check> => {
      const limite = new Date(Date.now() - soglia * 3600000).toISOString();
      const { count } = await db.from("outbox_messages").select("id", { count: "exact", head: true }).eq("stato", "in_coda").lt("creato_il", limite);
      const n = count ?? 0;
      return { nome: "code_bloccate", severita: n === 0 ? "ok" : n > 10 ? "critical" : "warn",
        dettaglio: n ? `${n} email ferme in coda da oltre ${soglia} ore` : `Nessuna email ferma da oltre ${soglia} ore`, dati: { bloccate: n, soglia_ore: soglia } };
    };
    const digest = async (): Promise<Check> => {
      const { data } = await db.from("reports_digest").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!data) return { nome: "cron_digest", severita: "warn", dettaglio: "Nessun report CEO ancora generato" };
      const ore = Math.round((Date.now() - new Date(data.created_at).getTime()) / 3600000);
      return { nome: "cron_digest", severita: ore <= 26 ? "ok" : ore <= 50 ? "warn" : "critical",
        dettaglio: `Ultimo report CEO ${ore} ore fa`, dati: { ultimo: data.created_at, ore } };
    };
    const qwenKey = async (): Promise<Check> => {
      if (!key) return { nome: "chiave_qwen", severita: "critical", dettaglio: "Chiave Qwen non configurata" };
      try {
        const r = await fetch(`${QWEN_URL}/models`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(8000) });
        await r.body?.cancel();
        return r.ok ? { nome: "chiave_qwen", severita: "ok", dettaglio: "Il motore Qwen risponde" }
          : { nome: "chiave_qwen", severita: "critical", dettaglio: `Qwen ha risposto con errore ${r.status}` };
      } catch { return { nome: "chiave_qwen", severita: "critical", dettaglio: "Qwen non raggiungibile" }; }
    };
    const spesa = async (): Promise<Check> => {
      const d = new Date(); const inizio = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
      const c = (t: string, col: string) => db.from(t).select("*", { count: "exact", head: true }).gte(col, inizio);
      const [a, r, o, p, g] = await Promise.all([
        c("agent_messages", "created_at"), c("reports_digest", "created_at"), c("outbox_messages", "creato_il"),
        db.from("content_calendar").select("*", { count: "exact", head: true }).gte("data_pubblicazione", inizio), c("guardian_checks", "created_at"),
      ]);
      const chiamate = Math.ceil((a.count ?? 0) / 2) + (r.count ?? 0) + (o.count ?? 0) + (p.count ?? 0) + (g.count ?? 0);
      const eur = Math.round(chiamate * costo * 1000) / 1000;
      const perc = budget > 0 ? Math.round((eur / budget) * 1000) / 10 : 0;
      return { nome: "budget", severita: perc < 70 ? "ok" : perc <= 100 ? "warn" : "critical",
        dettaglio: `Spesa stimata ${eur.toFixed(2)} € su ${budget} € (${perc}%)`, dati: { chiamate, spesa_eur: eur, budget_eur: budget, percentuale: perc } };
    };

    const checks = await Promise.all([uptime(), coda(), digest(), qwenKey(), spesa()]);
    const severita: Sev = checks.some((c) => c.severita === "critical") ? "critical" : checks.some((c) => c.severita === "warn") ? "warn" : "ok";

    let riassunto = checks.map((c) => `${c.nome}: ${c.dettaglio}`).join(". ");
    let azione = severita === "ok" ? "Nessuna azione necessaria." : checks.find((c) => c.severita === severita)!.dettaglio;
    const qwenOk = checks.find((c) => c.nome === "chiave_qwen")?.severita === "ok";
    if (key && qwenOk) {
      try {
        const qwen = createOpenAICompatible({ name: "qwen", apiKey: key, baseURL: QWEN_URL });
        const { text } = await generateText({
          model: qwen.chatModel("qwen-plus"), maxRetries: 0, temperature: 0.2, abortSignal: AbortSignal.timeout(25000),
          system: `Sei l'Agente Guardiano (SysAdmin & CFO) di StoreKey.eu. Leggi SOLO i controlli forniti e scrivi in italiano. Non inventare numeri. Rispondi SOLO con JSON: {"riassunto":"max 3 frasi da sala controllo","azione_prioritaria":"una azione concreta"}`,
          prompt: `Stato generale: ${severita}\nCONTROLLI:\n${JSON.stringify(checks, null, 2)}`,
        });
        const m = text.match(/\{[\s\S]*\}/);
        const p = m ? JSON.parse(m[0]) : null;
        if (typeof p?.riassunto === "string" && p.riassunto) riassunto = p.riassunto.slice(0, 1500);
        if (typeof p?.azione_prioritaria === "string" && p.azione_prioritaria) azione = p.azione_prioritaria.slice(0, 500);
      } catch (e) { console.error("Riassunto Qwen non disponibile:", e); }
    }

    const { data: saved, error } = await db.from("guardian_checks")
      .insert({ severita, checks, riassunto, azione_prioritaria: azione, created_by: userId }).select("*").single();
    if (error) throw error;
    return json({ successo: true, controllo: saved });
  } catch (error) {
    console.error("Errore Agente Guardiano:", error);
    return json({ error: "Il Guardiano non ha completato i controlli. Riprova." }, 500);
  }
});
