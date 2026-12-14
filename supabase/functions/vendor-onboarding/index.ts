import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { trustedOrigin } from "../_shared/billing-rules.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Non autenticato" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY non configurata");

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    // Get current profile
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (action === "status") {
      // Check Stripe account status
      if (!profile?.stripe_account_id) {
        return new Response(JSON.stringify({ onboarding_complete: false, has_account: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const account = await stripe.accounts.retrieve(profile.stripe_account_id);
      if (account.metadata?.user_id !== user.id) {
        return new Response(JSON.stringify({ error: "Conto pagamenti non valido" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const isComplete = account.charges_enabled && account.payouts_enabled;

      if (isComplete && !profile.stripe_onboarding_complete) {
        await supabaseAdmin
          .from("profiles")
          .update({ stripe_onboarding_complete: true })
          .eq("user_id", user.id);
      }

      return new Response(JSON.stringify({
        onboarding_complete: isComplete,
        has_account: true,
        charges_enabled: account.charges_enabled,
        payouts_enabled: account.payouts_enabled,
        requirements: account.requirements?.currently_due || [],
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create or get Stripe Connect account
    let stripeAccountId = profile?.stripe_account_id;
    if (stripeAccountId) {
      const existing = await stripe.accounts.retrieve(stripeAccountId);
      if (existing.metadata?.user_id !== user.id) {
        return new Response(JSON.stringify({ error: "Conto pagamenti non valido" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (!stripeAccountId) {
      const account = await stripe.accounts.create({
        type: "express",
        email: user.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: {
          platform: "storekey.eu",
          user_id: user.id,
        },
      });

      stripeAccountId = account.id;

      await supabaseAdmin
        .from("profiles")
        .update({ stripe_account_id: account.id })
        .eq("user_id", user.id);
    }

    // Generate onboarding link
    const origin = trustedOrigin(req);
    const accountLink = await stripe.accountLinks.create({
      account: stripeAccountId,
      refresh_url: `${origin}/dashboard?stripe_refresh=1`,
      return_url: `${origin}/dashboard?stripe_complete=1`,
      type: "account_onboarding",
    });

    return new Response(JSON.stringify({ onboarding_url: accountLink.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Vendor onboarding error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
