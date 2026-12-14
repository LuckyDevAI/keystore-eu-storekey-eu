// Chatbot di assistenza StoreKey.eu (utenti autenticati, conversazione salvata nell'account).
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { createOpenAI } from "npm:@ai-sdk/openai";
import { convertToModelMessages, streamText, type UIMessage } from "npm:ai";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM = `Sei l'assistente clienti di StoreKey.eu, marketplace europeo di prodotti digitali (app, giochi, licenze, abbonamenti, gift card, ricariche, streaming, cloud, corsi, DLC, crediti virtuali). Commissione venditori 10%.
Regole utili:
- Le licenze acquistate sono in "Le mie licenze" (/my-licenses). La chiave si ritira con un link monouso valido 2 ore (/ritira).
- Rimborso: garanzia StoreKey entro 1 mese + 14 giorni dall'acquisto se il prodotto non funziona o non corrisponde alla descrizione; il rimborso revoca la licenza.
- Pagamenti con Stripe e 3D Secure 2.0. Venditori: pagamento a fine mese dopo 14 giorni di fermo; prodotti approvati manualmente.
- Informazioni generali: modulo /info.
- Eliminazione account (Profilo > Elimina account): è immediata, irreversibile e NON dà diritto ad alcun rimborso, totale o parziale, del periodo di abbonamento già pagato. In inglese: account deletion is immediate, irreversible and does NOT entitle to any refund, full or partial. Disattivare il rinnovo è diverso e mantiene l'account.
- Venditori: quota annuale 19,90 €/anno (meno di un cappuccino al mese) per vendere prodotti a pagamento; 49,60 €/anno per pubblicare anche app o SaaS gratuiti.
- Non scrivere mai indirizzi email: per contatti indica solo i moduli del sito.
Rispondi in modo breve e cordiale nella lingua dell'utente. Non inventare dati su ordini specifici: non hai accesso agli ordini.
Se non riesci a risolvere, o il problema riguarda un ordine, un rimborso o un pagamento specifico, invita l'utente ad aprire una richiesta di assistenza nella pagina Supporto (/supporto), gestita dal nostro staff.`;

const json = (b: unknown, s: number) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) return json({ error: "Servizio AI non configurato" }, 500);

  const auth = req.headers.get("Authorization") ?? "";
  const anon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: { user } } = await anon.auth.getUser(auth.replace("Bearer ", ""));
  if (!user) return json({ error: "Accedi per usare l'assistente" }, 401);

  const body = await req.json().catch(() => null);
  const messages = body?.messages as UIMessage[] | undefined;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 200) {
    return json({ error: "Richiesta non valida" }, 400);
  }
  const last = messages[messages.length - 1];
  if (last?.role !== "user") return json({ error: "Richiesta non valida" }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error: insErr } = await admin.from("support_chat_messages").insert({ user_id: user.id, role: "user", message: last });
  if (insErr) console.error("save user msg", insErr.message);

  // Server-authoritative history: only messages saved by this function are sent to the model.
  const { data: stored } = await admin.from("support_chat_messages").select("role, message")
    .eq("user_id", user.id).order("created_at", { ascending: false }).limit(30);
  const history = (stored ?? []).reverse()
    .filter((r) => r.role === "user" || r.role === "assistant")
    .map((r) => ({ ...(r.message as UIMessage), role: r.role as "user" | "assistant" }));

  const lovable = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey: key,
    headers: { "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
  });

  const result = streamText({
    model: lovable.responses("openai/gpt-6-astra"),
    system: SYSTEM,
    messages: await convertToModelMessages(history),
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    headers: corsHeaders,
    onError: (e) => {
      const s = (e as { statusCode?: number })?.statusCode;
      if (s === 429) return "Troppe richieste, riprova tra poco.";
      if (s === 402) return "Assistente temporaneamente non disponibile.";
      return "Errore dell'assistente. Apri una richiesta in Supporto.";
    },
    onFinish: async ({ responseMessage }) => {
      const { error } = await admin.from("support_chat_messages").insert({
        user_id: user.id,
        role: "assistant",
        message: { ...responseMessage, parts: responseMessage.parts.filter((p) => p.type === "text") },
      });
      if (error) console.error("save assistant msg", error.message);
    },
  });
});
