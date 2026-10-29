import { createClient } from "npm:@supabase/supabase-js@2.99.3";
import { createOpenAICompatible } from "npm:@ai-sdk/openai-compatible@3.0.79";
import { generateText } from "npm:ai@7.0.113";
import { z } from "npm:zod@3.25.76";

// Local CORS avoids unsupported SDK subpath exports in edge runtimes.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
const bodySchema = z.object({ giorni: z.number().int().min(1).max(90).default(7) });
const digestSchema = z.object({
  sintesi: z.string().min(1).max(1500),
  trend: z.array(z.string().max(400)).max(8),
  alert: z.array(z.string().max(400)).max(8),
  azioni: z.array(z.string().max(400)).max(8),
});
const countBy = (rows: Record<string, unknown>[] | null, key: string) =>
  (rows ?? []).reduce<Record<string, number>>((a, r) => { const k = String(r[key] ?? "n/d"); a[k] = (a[k] ?? 0) + 1; return a; }, {});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    let user: { id: string } | null = null;
    const cronHeader = req.headers.get("x-cron-secret");
    if (cronHeader) {
      const { data: s } = await db.from("cron_secrets").select("secret").eq("name", "agente-analista").maybeSingle();
      if (!s?.secret || s.secret.length !== cronHeader.length || s.secret !== cronHeader) return json({ error: "Non autorizzato" }, 401);
    } else {
      const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
      if (!token) return json({ error: "Accedi per usare l'Agente Analista" }, 401);
      const { data: { user: u } } = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!).auth.getUser(token);
      if (!u) return json({ error: "Accedi per usare l'Agente Analista" }, 401);
      const { data: roles } = await db.from("user_roles").select("role").eq("user_id", u.id);
      if (!roles?.some((r) => r.role === "admin" || r.role === "manager")) return json({ error: "Riservato ad admin e manager" }, 403);
      user = u;
    }

    const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Periodo non valido (1-90 giorni)" }, 400);
    const { giorni } = parsed.data;
    const key = Deno.env.get("QWEN_API_KEY");
    if (!key) return json({ error: "Chiave Qwen non configurata" }, 503);
    const since = new Date(Date.now() - giorni * 86400000).toISOString();

    const [threads, msgs, leads, outbox, onb, orders, tickets] = await Promise.all([
      db.from("agent_threads").select("user_id").gte("created_at", since),
      db.from("agent_messages").select("id", { count: "exact", head: true }).gte("created_at", since),
      db.from("sales_leads").select("product,status").gte("created_at", since),
      db.from("outbox_messages").select("prodotto,stato").gte("creato_il", since),
      db.from("users_onboarding").select("prodotto,stato,step_corrente"),
      db.from("orders").select("amount,commission,status").eq("status", "completed").gte("paid_at", since),
      db.from("support_tickets").select("status").gte("created_at", since),
    ]);
    const metriche = {
      periodo_giorni: giorni,
      conversazioni: { nuove: threads.data?.length ?? 0, utenti_unici: new Set((threads.data ?? []).map((t) => t.user_id)).size, messaggi: msgs.count ?? 0 },
      vendite_closer: { totali: leads.data?.length ?? 0, per_prodotto: countBy(leads.data, "product"), per_stato: countBy(leads.data, "status") },
      onboarding: { email_generate: outbox.data?.length ?? 0, email_per_stato: countBy(outbox.data, "stato"), percorsi_per_stato: countBy(onb.data, "stato"), percorsi_per_prodotto: countBy(onb.data, "prodotto") },
      ordini: { completati: orders.data?.length ?? 0, incasso_eur: Math.round((orders.data ?? []).reduce((s, o) => s + Number(o.amount), 0) * 100) / 100, commissioni_eur: Math.round((orders.data ?? []).reduce((s, o) => s + Number(o.commission), 0) * 100) / 100 },
      assistenza: { ticket: tickets.data?.length ?? 0, per_stato: countBy(tickets.data, "status") },
    };

    const qwen = createOpenAICompatible({ name: "qwen", apiKey: key, baseURL: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1" });
    const { text } = await generateText({
      model: qwen.chatModel("qwen-max"), maxRetries: 0, temperature: 0.3, abortSignal: req.signal,
      system: `Sei l'Agente Analista (CEO Advisor) di StoreKey.eu. Leggi SOLO le metriche fornite e scrivi in italiano un digest esecutivo leggibile in 2 minuti. Non inventare numeri: cita solo quelli presenti. Se un dato è zero o mancante dillo. Segnala incongruenze (es. opportunità mostrate ma 0 convertite). Rispondi SOLO con JSON valido: {"sintesi":"paragrafo","trend":["..."],"alert":["..."],"azioni":["azione concreta"]}, max 5 voci per lista.`,
      prompt: `METRICHE ULTIMI ${giorni} GIORNI:\n${JSON.stringify(metriche, null, 2)}`,
    });
    const match = text.match(/\{[\s\S]*\}/);
    let raw: unknown = null;
    try { raw = match ? JSON.parse(match[0]) : null; } catch { raw = null; }
    const digest = digestSchema.safeParse(raw);
    if (!digest.success) return json({ error: "Qwen ha risposto in un formato inatteso. Riprova." }, 502);

    const { data: saved, error } = await db.from("reports_digest")
      .insert({ periodo_giorni: giorni, metriche, digest: digest.data, created_by: user?.id ?? null }).select("*").single();
    if (error) throw error;
    return json({ successo: true, report: saved });
  } catch (error) {
    console.error("Errore Agente Analista:", error);
    const status = (error as { statusCode?: number })?.statusCode;
    return json({ error: status === 429 ? "Limite Qwen raggiunto: riprova più tardi." : "L'Agente Analista non ha completato la richiesta. Riprova." }, 500);
  }
});
