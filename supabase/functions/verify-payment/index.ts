import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { fulfillSession } from "../_shared/fulfill.ts";
import { fulfillSubscriptionSession } from "../_shared/billing.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Non autenticato" }, 401);
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !user) return json({ error: "Non autenticato" }, 401);

    const body = await req.json().catch(() => ({}));
    const sessionId = typeof body?.session_id === "string" ? body.session_id : "";
    if (!sessionId || sessionId.length > 200) {
      return json({ error: "session_id obbligatorio" }, 400);
    }

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY non configurata");

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    // L'acquirente può verificare solo la propria sessione.
    if (session.metadata?.buyer_id !== user.id) {
      return json({ error: "Sessione non trovata" }, 404);
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const result = session.mode === "subscription" ? await fulfillSubscriptionSession(stripe, supabaseAdmin, session) : await fulfillSession(stripe, supabaseAdmin, session);

    // La chiave NON viene restituita qui: il client riceve solo un token di
    // ritiro monouso, valido 2 ore, da riscattare nella pagina di ritiro.
    return json({
      status: result.status,
      paid: session.payment_status === "paid",
      claim_token: result.claim_token ?? null,
    });
  } catch (error) {
    console.error("[VERIFY-PAYMENT]", (error as Error).message);
    return json({ error: (error as Error).message }, 500);
  }
});
