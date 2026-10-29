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

const LINKS: Record<string, string> = {
  storekey: "https://storekey.eu",
  mailcripty: "https://mailcripty.com",
  gemellodigitale: "https://gemellodigitale.io",
};
const NAMES: Record<string, string> = { storekey: "StoreKey.eu", mailcripty: "MailCripty", gemellodigitale: "Gemello AGI" };

// Default samples use only confirmed facts (self-seeded because data tools are read-only).
const SAMPLES = [
  { prodotto: "storekey", argomento: "Lancio StoreKey per sviluppatori indie",
    linkedin_post: "Sei uno sviluppatore indie? Con StoreKey.eu, marketplace europeo conforme al Digital Markets Act e alle norme USA, la commissione è del 10%: tu tieni il 90%. Inizia a vendere oggi. #IndieDev #DigitalMarketsAct",
    x_thread: ["Sei uno sviluppatore indie e il 30% degli store tradizionali ti pesa?", "StoreKey.eu è il marketplace europeo conforme al DMA: commissione al 10%.", "Vendi app, giochi e licenze tenendo il 90%. #IndieDev"] },
  { prodotto: "mailcripty", argomento: "Promo MailCripty",
    linkedin_post: "La privacy delle email non dovrebbe essere un lusso. MailCripty: 10 € il primo anno, poi 10 € a semestre. #Privacy #Email",
    x_thread: ["Pensi che un'email privata costi troppo?", "MailCripty: 10 € il primo anno, poi 10 € a semestre.", "Proteggi le tue comunicazioni. #Privacy"] },
  { prodotto: "gemellodigitale", argomento: "Presentazione Gemello AGI",
    linkedin_post: "Conosci Gemello AGI (Ever Twin AI in inglese)? Il tuo gemello digitale basato sull'intelligenza artificiale. Scoprilo oggi. #AI #GemelloAGI",
    x_thread: ["Hai mai immaginato un gemello digitale tutto tuo?", "Gemello AGI (Ever Twin AI) è il tuo gemello digitale AI.", "Scoprilo oggi. #AI"] },
];

const bodySchema = z.object({
  azione: z.enum(["init", "pubblica"]).default("pubblica"),
  content_id: z.number().int().positive().optional(),
  piattaforma: z.enum(["linkedin", "x"]).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Accedi per usare l'Agente Publisher" }, 401);
    const { data: { user } } = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!).auth.getUser(token);
    if (!user) return json({ error: "Accedi per usare l'Agente Publisher" }, 401);
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", user.id);
    if (!roles?.some((r) => r.role === "admin" || r.role === "manager")) return json({ error: "Riservato ad admin e manager" }, 403);

    const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Richiesta non valida" }, 400);
    const { azione, content_id, piattaforma } = parsed.data;

    if (azione === "init") {
      const { count } = await db.from("content_library").select("id", { count: "exact", head: true });
      if (!count) await db.from("content_library").insert(SAMPLES);
      return json({ successo: true });
    }
    if (!content_id || !piattaforma) return json({ error: "Contenuto o piattaforma mancanti" }, 400);

    const { data: c } = await db.from("content_library").select("*").eq("id", content_id).maybeSingle();
    if (!c) return json({ error: "Contenuto non trovato" }, 404);
    const link = LINKS[c.prodotto] ?? LINKS.storekey;
    const nome = NAMES[c.prodotto] ?? c.prodotto;
    const sorgente = piattaforma === "linkedin" ? c.linkedin_post : JSON.stringify(c.x_thread ?? []);
    if (!sorgente) return json({ error: "Questo contenuto non ha testo per la piattaforma scelta" }, 400);

    const key = Deno.env.get("QWEN_API_KEY");
    if (!key) return json({ error: "Chiave Qwen non configurata" }, 503);
    const qwen = createOpenAICompatible({ name: "qwen", apiKey: key, baseURL: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1" });
    const istruzioni = piattaforma === "linkedin"
      ? "Ottimizza per LinkedIn: tono professionale, paragrafi brevi, 3-5 hashtag pertinenti in fondo."
      : "Ottimizza come thread per X: ogni tweet max 270 caratteri, numerati 1/N, separati da una riga vuota, 2-3 hashtag nell'ultimo.";
    const { text } = await generateText({
      model: qwen.chatModel("qwen-max"), maxRetries: 0, temperature: 0.4, abortSignal: req.signal,
      system: `Sei l'Agente Publisher di StoreKey.eu. Prodotto: ${nome}. ${istruzioni} Includi una volta il link ufficiale ${link} se manca. Non aggiungere prezzi, numeri o funzionalità che non sono nel testo originale. Il nome corretto è "${nome}". Rispondi SOLO con il testo finale da pubblicare, nella lingua originale.`,
      prompt: sorgente,
    });
    const testo = text.trim().slice(0, 6000);
    if (!testo) return json({ error: "Qwen ha restituito un testo vuoto. Riprova." }, 502);
    const now = new Date().toISOString();
    const { data: saved, error } = await db.from("content_calendar").insert({
      content_library_id: c.id, piattaforma, testo_finale: testo, stato: "pubblicato", pubblicato_il: now, data_pubblicazione: now,
    }).select("*").single();
    if (error) throw error;
    return json({ successo: true, post: saved });
  } catch (error) {
    console.error("Errore Agente Publisher:", error);
    const status = (error as { statusCode?: number })?.statusCode;
    return json({ error: status === 429 ? "Limite Qwen raggiunto: riprova più tardi." : "L'Agente Publisher non ha completato la richiesta. Riprova." }, 500);
  }
});
