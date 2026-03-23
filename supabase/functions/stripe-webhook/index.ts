import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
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

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    return new Response("STRIPE_SECRET_KEY not set", { status: 500 });
  }

  const stripe = new Stripe(stripeKey, {
    apiVersion: "2023-10-16",
    httpClient: Stripe.createFetchHttpClient(),
  });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  // Verify webhook signature
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  let event: Stripe.Event;
  try {
    const body = await req.text();
    if (webhookSecret) {
      const sig = req.headers.get("stripe-signature");
      if (!sig) {
        return new Response("Missing stripe-signature header", { status: 400 });
      }
      event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
    } else {
      console.warn("[WEBHOOK] No STRIPE_WEBHOOK_SECRET set, skipping signature verification");
      event = JSON.parse(body) as Stripe.Event;
    }
  } catch (err) {
    console.error("[WEBHOOK] Signature verification failed:", err.message);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  console.log(`[WEBHOOK] Event: ${event.type}`);

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status !== "paid") break;

      const productId = session.metadata?.product_id;
      const vendorId = session.metadata?.vendor_id;
      const buyerId = session.metadata?.buyer_id;

      if (!productId || !vendorId || !buyerId) {
        console.error("[WEBHOOK] Missing metadata");
        break;
      }

      // Update order status
      await supabaseAdmin
        .from("orders")
        .update({
          status: "completed",
          stripe_payment_intent_id: session.payment_intent as string,
        })
        .eq("stripe_session_id", session.id);

      // Create license for buyer
      const { error: licError } = await supabaseAdmin.from("licenses").insert({
        product_id: productId,
        vendor_id: vendorId,
        buyer_id: buyerId,
        status: "active",
        license_type: "perpetual",
        order_id: null, // will link after
      });

      if (licError) {
        console.error("[WEBHOOK] License creation error:", licError);
      }

      // Link license to order
      const { data: order } = await supabaseAdmin
        .from("orders")
        .select("id")
        .eq("stripe_session_id", session.id)
        .single();

      if (order) {
        const { data: license } = await supabaseAdmin
          .from("licenses")
          .select("id, license_key")
          .eq("product_id", productId)
          .eq("buyer_id", buyerId)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (license) {
          await supabaseAdmin
            .from("licenses")
            .update({ order_id: order.id })
            .eq("id", license.id);

          await supabaseAdmin
            .from("orders")
            .update({ license_key_delivered: license.license_key })
            .eq("id", order.id);
        }
      }

      console.log(`[WEBHOOK] Order completed for session ${session.id}`);
      break;
    }

    case "charge.dispute.created": {
      const dispute = event.data.object as Stripe.Dispute;
      await supabaseAdmin
        .from("orders")
        .update({ status: "disputed" })
        .eq("stripe_payment_intent_id", dispute.payment_intent as string);
      console.log(`[WEBHOOK] Dispute created for PI ${dispute.payment_intent}`);
      break;
    }

    case "charge.dispute.closed": {
      const dispute = event.data.object as Stripe.Dispute;
      if (dispute.status === "lost") {
        await supabaseAdmin
          .from("orders")
          .update({ status: "chargeback_lost" })
          .eq("stripe_payment_intent_id", dispute.payment_intent as string);
      }
      break;
    }

    default:
      break;
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
