import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { trustedOrigin } from "../_shared/billing.ts";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
    const { data: { user }, error } = await db.auth.getUser((req.headers.get("authorization") ?? "").replace(/^Bearer /i, ""));
    if (error || !user) return json({ error: "Non autenticato" }, 401);
    const parsed = z.object({ subscription_id: z.string().uuid() }).safeParse(await req.json());
    if (!parsed.success) return json({ error: "Abbonamento non valido" }, 400);
    const { data: sub } = await db.from("subscriptions").select("stripe_subscription_id,stripe_customer_id").eq("id", parsed.data.subscription_id).eq("buyer_id", user.id).single();
    if (!sub) return json({ error: "Abbonamento non trovato" }, 404);
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", { apiVersion: "2023-10-16", httpClient: Stripe.createFetchHttpClient() });
    // Dedicated portal settings: cancel only, at paid-period end, no plan switching.
    const configurations = await stripe.billingPortal.configurations.list({ limit: 100 });
    let configuration = configurations.data.find(c => c.active && c.metadata?.storekey === "subscription-cancel-v1");
    if (!configuration) configuration = await stripe.billingPortal.configurations.create({ business_profile: { headline: "StoreKey.eu", privacy_policy_url: "https://storekey.eu/privacy", terms_of_service_url: "https://storekey.eu/termini" }, features: { subscription_cancel: { enabled: true, mode: "at_period_end" }, subscription_update: { enabled: false }, payment_method_update: { enabled: true }, invoice_history: { enabled: true } }, metadata: { storekey: "subscription-cancel-v1" } });
    const session = await stripe.billingPortal.sessions.create({ customer: sub.stripe_customer_id, configuration: configuration.id, return_url: `${trustedOrigin(req)}/my-licenses` });
    return json({ url: session.url });
  } catch {
    return json({ error: "Gestione abbonamento non disponibile. Riprova o contatta il supporto." }, 500);
  }
});