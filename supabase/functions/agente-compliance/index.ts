import { createClient } from "npm:@supabase/supabase-js@2.99.3";
import { createOpenAICompatible } from "npm:@ai-sdk/openai-compatible@3.0.79";
import { generateText } from "npm:ai@7.0.113";
import { z } from "npm:zod@3.23.8";

// Local CORS avoids unsupported SDK subpath exports in edge runtimes.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
const QWEN_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
const REFUND = "1 mese + 14 giorni"; // keep in sync with src/lib/refund.ts

const REGOLE_BASE = [
  { codice: "GDPR_DATI", ambito: "privacy", gravita: "critica", regola: "Nessuna raccolta o condivisione di dati personali senza base giuridica, informativa chiara e consenso quando richiesto (GDPR)." },
  { codice: "GDPR_DIRITTI", ambito: "privacy", gravita: "critica", regola: "Le richieste di accesso, rettifica, cancellazione e portabilità vanno evase entro 30 giorni (art. 12 GDPR)." },
  { codice: "RIMBORSI", ambito: "consumatori", gravita: "critica", regola: `La politica di rimborso StoreKey è ${REFUND} dall'acquisto: nessun testo può promettere condizioni diverse.` },
  { codice: "PREZZI", ambito: "consumatori", gravita: "media", regola: "Prezzi chiari in euro, IVA e rinnovi degli abbonamenti indicati, nessun costo nascosto." },
  { codice: "DMA_DSA", ambito: "piattaforma", gravita: "media", regola: "Trasparenza su venditore, commissione e criteri di approvazione; nessuna pratica discriminatoria (DMA/DSA)." },
  { codice: "PUBBLICITA", ambito: "marketing", gravita: "critica", regola: "Vietate affermazioni non verificabili, superlativi assoluti non dimostrati, garanzie inesistenti o urgenza falsa (Dir. 2005/29/CE)." },
  { codice: "MARCHI", ambito: "proprietà intellettuale", gravita: "critica", regola: "Vietato usare marchi di terzi o vendere codici senza diritto di rivendita; non nominare concorrenti in modo denigratorio." },
];

const Body = z.object({
  tipo: z.enum(["listing", "marketing", "privacy_request"]),
  prodotto: z.string().max(120).optional().default(""),
  contenuto: z.string().trim().min(10).max(8000),
});
const Problema = z.object({
  codice: z.string().catch("ALTRO"), gravita: z.enum(["bassa", "media", "critica"]).catch("media"),
  descrizione: z.string().catch(""), suggerimento: z.string().catch(""),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Accedi per usare l'Agente Compliance" }, 401);
    const { data: { user } } = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!).auth.getUser(token);
    if (!user) return json({ error: "Accedi per usare l'Agente Compliance" }, 401);
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", user.id);
    if (!roles?.some((r) => r.role === "admin" || r.role === "manager")) return json({ error: "Riservato ad admin e manager" }, 403);

    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Testo mancante o troppo corto (minimo 10 caratteri)" }, 400);
    const { tipo, prodotto, contenuto } = parsed.data;

    const key = Deno.env.get("QWEN_API_KEY");
    if (!key) return json({ error: "Chiave Qwen non configurata" }, 500);

    let { data: regole } = await db.from("compliance_checklist").select("codice,ambito,regola,gravita").eq("attiva", true);
    if (!regole?.length) {
      const { count } = await db.from("compliance_checklist").select("id", { count: "exact", head: true });
      if (!count) {
        await db.from("compliance_checklist").insert(REGOLE_BASE);
        regole = REGOLE_BASE;
      }
    }

    const istruzioni = {
      listing: "Analizza una scheda prodotto di un venditore del marketplace.",
      marketing: "Analizza un contenuto marketing (post, email, annuncio).",
      privacy_request: "Analizza una richiesta GDPR di un utente e prepara in 'bozza_risposta' una risposta formale in italiano firmata 'Team Privacy StoreKey.eu', con impegno a rispondere entro 30 giorni e contatto support@mailcripty.com.",
    }[tipo];

    const qwen = createOpenAICompatible({ name: "qwen", apiKey: key, baseURL: QWEN_URL });
    const { text } = await generateText({
      model: qwen.chatModel("qwen-max"), maxRetries: 0, temperature: 0.1, abortSignal: AbortSignal.timeout(45000),
      system: `Sei l'Agente Compliance (Legale EU) di StoreKey.eu, marketplace europeo conforme a GDPR, DMA e norme USA. Prodotti confermati: Gemello AGI (in inglese Ever Twin AI), MailCripty, StoreKey.eu. ${istruzioni}
Valuta SOLO rispetto a queste regole:\n${JSON.stringify(regole ?? [], null, 1)}
Non inventare fatti. Rispondi SOLO con JSON:
{"verdetto":"approvato|da_rivedere|respinto","punteggio":0-100,"problemi":[{"codice":"CODICE_REGOLA","gravita":"bassa|media|critica","descrizione":"...","suggerimento":"..."}],"bozza_risposta":"solo per privacy_request, altrimenti stringa vuota"}`,
      prompt: `Prodotto: ${prodotto || "non indicato"}\nTESTO:\n${contenuto}`,
    });
    const m = text.match(/\{[\s\S]*\}/);
    const p = m ? JSON.parse(m[0]) : {};
    const problemi = z.array(Problema).catch([]).parse(p.problemi).slice(0, 20);
    let verdetto = ["approvato", "da_rivedere", "respinto"].includes(p.verdetto) ? p.verdetto : "da_rivedere";
    // Deterministic gate: the code, not the AI, decides the final verdict.
    if (problemi.some((x) => x.gravita === "critica")) verdetto = "respinto";
    else if (verdetto === "approvato" && problemi.some((x) => x.gravita === "media")) verdetto = "da_rivedere";
    const punteggio = Math.max(0, Math.min(100, Math.round(Number(p.punteggio) || 0)));
    const bozza = tipo === "privacy_request" && typeof p.bozza_risposta === "string" ? p.bozza_risposta.slice(0, 5000) : null;

    const { data: saved, error } = await db.from("compliance_reviews").insert({
      tipo, prodotto: prodotto || null, contenuto, verdetto, punteggio, problemi, bozza_risposta: bozza, created_by: user.id,
    }).select("*").single();
    if (error) throw error;
    return json({ successo: true, revisione: saved });
  } catch (error) {
    console.error("Errore Agente Compliance:", error);
    return json({ error: "L'Agente Compliance non ha completato l'analisi. Riprova." }, 500);
  }
});
