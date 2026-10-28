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
const bodySchema = z.object({
  user_email: z.string().trim().toLowerCase().email().max(255),
  prodotto: z.enum(["storekey", "mailcripty", "gemellodigitale"]),
});
const mailSchema = z.object({ oggetto: z.string().min(1).max(120), corpo_messaggio: z.string().min(1).max(4000) });

const DEFAULT_STEPS = [
  { prodotto: "storekey", step_numero: 1, obiettivo: "Setup account venditore", prompt_ai: "Genera un messaggio di benvenuto per un nuovo sviluppatore su StoreKey.eu. Tono amichevole ma business-oriented. Spiega che deve solo caricare la sua prima app e ricorda che trattiene il 90% dei guadagni (commissione dello store solo 10%). Max 60 parole." },
  { prodotto: "storekey", step_numero: 2, obiettivo: "Pubblicazione prima app", prompt_ai: "Genera un messaggio che guida il venditore a pubblicare la sua prima app su StoreKey.eu. Suggerisci di preparare icona, descrizione e file (APK/EXE/DMG). Ricorda che ogni prodotto viene approvato dallo staff e ogni file è scansionato contro i malware. Max 60 parole." },
  { prodotto: "mailcripty", step_numero: 1, obiettivo: "Attivazione chiavi", prompt_ai: "Genera un messaggio di benvenuto per MailCripty. Obiettivo vitale: generare la Master Password e salvare la recovery key. Sottolinea con tono serio ma empatico la zero-knowledge: se perde la password non possiamo recuperarla. Max 60 parole." },
  { prodotto: "mailcripty", step_numero: 2, obiettivo: "Prima email sicura", prompt_ai: "Genera un messaggio che incoraggia l'utente a inviare la sua prima email sicura con MailCripty a un amico fidato o a se stesso, per vedere la crittografia in azione. Max 50 parole." },
  { prodotto: "gemellodigitale", step_numero: 1, obiettivo: "Clonazione vocale", prompt_ai: "Genera un messaggio di benvenuto per Gemello AGI. Invita l'utente a registrare la sua voce per almeno 1 minuto in un ambiente silenzioso per creare il suo gemello digitale. Ricorda che i suoi dati sono protetti con crittografia. Max 60 parole." },
  { prodotto: "gemellodigitale", step_numero: 2, obiettivo: "Primo ricordo", prompt_ai: "Genera un messaggio che invita l'utente a caricare il suo primo ricordo prezioso (foto, video o testo) su Gemello AGI per iniziare ad addestrare il suo gemello digitale. Max 50 parole." },
];
const NAMES: Record<string, string> = { storekey: "StoreKey.eu", mailcripty: "MailCripty", gemellodigitale: "Gemello AGI" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Accedi per usare l'Agente Onboarding" }, 401);
    const { data: { user } } = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!).auth.getUser(token);
    if (!user) return json({ error: "Accedi per usare l'Agente Onboarding" }, 401);
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", user.id);
    if (!roles?.some((r) => r.role === "admin" || r.role === "manager")) return json({ error: "Riservato ad admin e manager" }, 403);

    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Inserisci un'email valida e scegli il prodotto" }, 400);
    const { user_email, prodotto } = parsed.data;
    const key = Deno.env.get("QWEN_API_KEY");
    if (!key) return json({ error: "Chiave Qwen non configurata" }, 503);

    const { count } = await db.from("onboarding_steps").select("id", { count: "exact", head: true });
    if (!count) await db.from("onboarding_steps").upsert(DEFAULT_STEPS, { onConflict: "prodotto,step_numero", ignoreDuplicates: true });

    let { data: track } = await db.from("users_onboarding").select("id, step_corrente, stato")
      .eq("user_email", user_email).eq("prodotto", prodotto).maybeSingle();
    if (!track) {
      const { data, error } = await db.from("users_onboarding").insert({ user_email, prodotto }).select("id, step_corrente, stato").single();
      if (error) throw error;
      track = data;
    }
    if (track.stato === "completato") return json({ completato: true, messaggio: "Onboarding già completato" });

    const { data: step } = await db.from("onboarding_steps").select("prompt_ai, obiettivo")
      .eq("prodotto", prodotto).eq("step_numero", track.step_corrente).eq("attivo", true).maybeSingle();
    if (!step) {
      await db.from("users_onboarding").update({ stato: "completato", updated_at: new Date().toISOString() }).eq("id", track.id);
      return json({ completato: true, messaggio: "Onboarding completato con successo!" });
    }

    const { data: kb } = await db.from("knowledge_base").select("argomento,contenuto").eq("verified", true).in("prodotto", [prodotto, "storekey"]);
    const facts = (kb ?? []).map((r) => `${r.argomento}: ${r.contenuto}`).join("\n");
    const qwen = createOpenAICompatible({ name: "qwen", apiKey: key, baseURL: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1" });
    const { text } = await generateText({
      model: qwen.chatModel("qwen-max"), maxRetries: 0, temperature: 0.6, abortSignal: req.signal,
      system: `Sei l'Agente Customer Success di StoreKey.eu (filosofia "Best Products, Low Cost"). Scrivi email di onboarding in italiano per ${NAMES[prodotto]}. Usa SOLO i fatti confermati: non inventare prezzi, sconti o funzioni. Non nominare concorrenti. Rispondi SOLO con JSON valido: {"oggetto":"max 40 caratteri","corpo_messaggio":"testo leggibile con una chiara call to action finale"}.\nFATTI CONFERMATI:\n${facts}`,
      prompt: `Obiettivo: ${step.obiettivo}\nIstruzioni: ${step.prompt_ai}`,
    });
    const match = text.match(/\{[\s\S]*\}/);
    const mail = mailSchema.safeParse(match ? JSON.parse(match[0]) : null);
    if (!mail.success) return json({ error: "Qwen ha risposto in un formato inatteso. Riprova." }, 502);

    const { error: outErr } = await db.from("outbox_messages").insert({ user_email, prodotto, step_numero: track.step_corrente, ...mail.data });
    if (outErr) throw outErr;
    await db.from("users_onboarding").update({ step_corrente: track.step_corrente + 1, updated_at: new Date().toISOString() }).eq("id", track.id);
    return json({ successo: true, step_inviato: track.step_corrente, oggetto: mail.data.oggetto });
  } catch (error) {
    console.error("Errore Agente Onboarding:", error);
    const status = (error as { statusCode?: number })?.statusCode;
    return json({ error: status === 429 ? "Limite Qwen raggiunto: riprova più tardi." : "L'Agente Onboarding non ha completato la richiesta. Riprova." }, 500);
  }
});
