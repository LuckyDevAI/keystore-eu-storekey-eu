import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { checkoutBody, subscriptionCheckout, trustedOrigin } from "../_shared/billing.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Verify user auth
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Non autenticato" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = checkoutBody.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Prodotto valido e consenso alla consegna digitale obbligatori" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { product_id } = parsed.data;
    const origin = trustedOrigin(req);

    // Use service role to read product and vendor info
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Velocity check anti-carding: massimo 5 tentativi di acquisto in 10 minuti
    // e 15 in 24 ore per lo stesso acquirente.
    const now = Date.now();
    const { count: recentCount } = await supabaseAdmin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("buyer_id", user.id)
      .gte("created_at", new Date(now - 10 * 60 * 1000).toISOString());

    const { count: dailyCount } = await supabaseAdmin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("buyer_id", user.id)
      .gte("created_at", new Date(now - 24 * 60 * 60 * 1000).toISOString());
    const { count: subRecent, error: subLimitError } = await supabaseAdmin.from("audit_log").select("id", { count: "exact", head: true }).eq("actor_id", user.id).eq("action", "subscription_checkout").gte("created_at", new Date(now - 10 * 60 * 1000).toISOString());
    const { count: subDaily } = await supabaseAdmin.from("audit_log").select("id", { count: "exact", head: true }).eq("actor_id", user.id).eq("action", "subscription_checkout").gte("created_at", new Date(now - 24 * 60 * 60 * 1000).toISOString());
    if (subLimitError) throw subLimitError;

    if ((recentCount ?? 0) + (subRecent ?? 0) >= 5 || (dailyCount ?? 0) + (subDaily ?? 0) >= 15) {
      console.warn("[CHECKOUT] Velocity limit raggiunto per l'utente", user.id);
      return new Response(
        JSON.stringify({
          error:
            "Troppi tentativi di acquisto ravvicinati. Per sicurezza attendi qualche minuto prima di riprovare.",
        }),
        {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Get product
    const { data: product, error: prodError } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("id", product_id)
      .eq("status", "published")
      .single();

    if (prodError || !product) {
      return new Response(JSON.stringify({ error: "Prodotto non disponibile" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get vendor profile for Stripe Connect
    const { data: vendorProfile } = await supabaseAdmin
      .from("profiles")
      .select("stripe_account_id, stripe_onboarding_complete, commission_rate")
      .eq("user_id", product.vendor_id)
      .single();

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY non configurata");
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    const amountCents = Math.round(product.price * 100);
    const commissionRate = vendorProfile?.commission_rate ?? 0.10;
    const platformFee = Math.round(amountCents * commissionRate);
    if (product.billing_model === "subscription") {
      const session = await subscriptionCheckout(stripe, supabaseAdmin, product, user, commissionRate, origin);
      return new Response(JSON.stringify({ session_id: session.id, checkout_url: session.url }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Build checkout session config
    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      mode: "payment",
      customer_email: user.email,
      payment_method_types: ["card"],
      payment_method_options: {
        card: {
          request_three_d_secure: "automatic",
        },
      },
      line_items: [
        {
          price_data: {
            currency: product.currency || "eur",
            product_data: {
              name: product.name,
              description: product.description || undefined,
              metadata: { product_id: product.id },
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/store`,
      metadata: {
        product_id: product.id,
        vendor_id: product.vendor_id,
        buyer_id: user.id,
        digital_waiver: "true",
      },
    };

    // Se il venditore ha Stripe Connect attivo, Stripe divide automaticamente
    // l'incasso: commissione allo Store, netto al venditore.
    const connectReady = Boolean(
      vendorProfile?.stripe_account_id && vendorProfile?.stripe_onboarding_complete
    );

    if (connectReady && vendorProfile?.stripe_account_id) {
      sessionConfig.payment_intent_data = {
        application_fee_amount: platformFee,
        transfer_data: {
          destination: vendorProfile.stripe_account_id,
        },
        metadata: {
          product_id: product.id,
          vendor_id: product.vendor_id,
          buyer_id: user.id,
          platform_fee_cents: platformFee.toString(),
        },
      };
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    const commissionAmount = Math.round(product.price * commissionRate * 100) / 100;

    // Pre-create order as pending
    await supabaseAdmin.from("orders").insert({
      stripe_session_id: session.id,
      stripe_payment_intent_id: (session.payment_intent as string) || null,
      product_id: product.id,
      vendor_id: product.vendor_id,
      buyer_id: user.id,
      amount: product.price,
      commission: commissionAmount,
      net_amount: Math.round((product.price - commissionAmount) * 100) / 100,
      commission_rate: commissionRate,
      status: "pending",
      payout_status: "pending",
    });


    return new Response(
      JSON.stringify({ session_id: session.id, checkout_url: session.url }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Checkout error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
