// Valutazione AI dei rischi normativi di un prodotto (solo venditori autenticati).
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { createOpenAI } from "npm:@ai-sdk/openai";
import { streamText, Output, NoObjectGeneratedError } from "npm:ai";
import { z } from "npm:zod";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const inputSchema = z.object({
  name: z.string().trim().min(2).max(150),
  category: z.string().trim().max(50).optional().default(""),
  description: z.string().trim().min(20).max(4000),
  origin: z.string().trim().min(5).max(2000),
});

const resultSchema = z.object({
  risk_level: z.enum(["basso", "medio", "alto", "vietato"]),
  summary: z.string(),
  risks: z.array(z.object({
    area: z.string(),
    severity: z.enum(["basso", "medio", "alto"]),
    detail: z.string(),
  })),
  checks: z.array(z.object({
    title: z.string(),
    how: z.string(),
  })),
  allowed_on_storekey: z.boolean(),
});

const SYSTEM = `Sei un consulente di conformità per StoreKey.eu, marketplace europeo di prodotti digitali (app, giochi, licenze, abbonamenti, gift card, ricariche, streaming, cloud, corsi, DLC, crediti virtuali, strumenti per sviluppatori).
Valuta i rischi normativi UE: diritto di rivendita e origine delle chiavi, licenze OEM/volume, restrizioni geografiche, diritto di recesso (Dir. 2011/83/UE, contenuti digitali), IVA OSS, GDPR, DSA, tutela consumatori, proprietà intellettuale, antiriciclaggio.
Politica StoreKey: VIETATI account già creati o condivisi, licenze "lifetime" di origine non documentata, chiavi OEM/volume a privati, crediti per scommesse/casinò/poker, carte prepagate finanziarie, criptovalute, viaggi. Ammessi solo codici ufficiali con diritto di rivendita documentato.
Se il prodotto rientra nei vietati: risk_level "vietato" e allowed_on_storekey false.
Rispondi in italiano, conciso: al massimo 6 rischi e 8 verifiche concrete. Non sei un avvocato: resta pratico.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) return json({ error: "Servizio AI non configurato" }, 500);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Non autenticato" }, 401);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user } } = await sb.auth.getUser(authHeader.replace("Bearer ", ""));
    if (!user) return json({ error: "Non autenticato" }, 401);

    const parsed = inputSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Compila nome, descrizione (min 20 caratteri) e origine" }, 400);
    const p = parsed.data;

    const lovable = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey: key,
      headers: { "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });

    const result = streamText({
      model: lovable.responses("openai/gpt-6-astra"),
      system: SYSTEM,
      output: Output.object({ schema: resultSchema }),
      prompt: `Prodotto: ${p.name}\nCategoria: ${p.category || "non indicata"}\nDescrizione: ${p.description}\nOrigine dichiarata: ${p.origin}`,
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });

    try {
      const output = await result.output;
      return json({ result: output });
    } catch (e) {
      if (NoObjectGeneratedError.isInstance(e)) return json({ error: "Risposta AI non valida, riprova" }, 502);
      throw e;
    }
  } catch (e) {
    const status = (e as { statusCode?: number })?.statusCode;
    if (status === 429) return json({ error: "Troppe richieste, riprova tra poco" }, 429);
    if (status === 402) return json({ error: "Crediti AI esauriti. Contatta l'amministratore." }, 402);
    if (status === 403) return json({ error: "Accesso al servizio AI negato" }, 403);
    console.error("compliance-check error", e);
    return json({ error: "Errore durante la valutazione" }, 500);
  }
});
