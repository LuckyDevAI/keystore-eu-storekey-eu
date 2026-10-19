import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { fulfillSession } from "../_shared/fulfill.ts";
import { fulfillSubscriptionSession, paidInvoice, reconcileSubscription, reconcileCharge } from "../_shared/billing.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    return new Response("Payment configuration unavailable", { status: 500, headers: corsHeaders });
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
    if (!webhookSecret) return new Response("Signature configuration unavailable", { status: 503, headers: corsHeaders });
    const sig = req.headers.get("stripe-signature");
    if (!sig) return new Response("Missing signature", { status: 400, headers: corsHeaders });
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err) {
    console.error("[WEBHOOK] Signature verification failed:", err.message);
    return new Response("Invalid webhook signature", { status: 400, headers: corsHeaders });
  }

  console.log(`[WEBHOOK] Event: ${event.type}`);

  try {
  const { data: processed, error: readError } = await supabaseAdmin.from("billing_events").select("event_id").eq("event_id", event.id).maybeSingle();
  if (readError) throw readError;
  if (processed) return new Response(JSON.stringify({ received: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const result = session.mode === "subscription" ? await fulfillSubscriptionSession(stripe, supabaseAdmin, session) : await fulfillSession(stripe, supabaseAdmin, session);
      console.log(`[WEBHOOK] Session ${session.id} -> ${result.status}`);
      break;
    }

    case "invoice.paid": {
      await paidInvoice(stripe, supabaseAdmin, event.data.object as Stripe.Invoice);
      break;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const id = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
      if (id) {
        const sub = await stripe.subscriptions.retrieve(id);
        if (sub.metadata.buyer_id) await reconcileSubscription(stripe, supabaseAdmin, id);
      }
      // Never advance the paid license period for a failed invoice.
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      if (subscription.metadata.buyer_id) await reconcileSubscription(stripe, supabaseAdmin, subscription.id);
      break;
    }
    case "charge.refunded": {
      await reconcileCharge(stripe, supabaseAdmin, event.data.object as Stripe.Charge);
      break;
    }

    case "charge.dispute.created": {
      const dispute = event.data.object as Stripe.Dispute;
      const chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge.id;
      const { data: recurring } = await supabaseAdmin.from("orders").select("subscription_id").eq("stripe_payment_intent_id", dispute.payment_intent as string).maybeSingle();
      await reconcileCharge(stripe, supabaseAdmin, await stripe.charges.retrieve(chargeId));
      if (recurring?.subscription_id) break;
      await supabaseAdmin
        .from("orders")
        .update({ status: "disputed" })
        .eq("stripe_payment_intent_id", dispute.payment_intent as string);
      console.log(`[WEBHOOK] Dispute created for PI ${dispute.payment_intent}`);
      break;
    }

    case "charge.dispute.closed": {
      const dispute = event.data.object as Stripe.Dispute;
      const chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge.id;
      const { data: recurring } = await supabaseAdmin.from("orders").select("subscription_id").eq("stripe_payment_intent_id", dispute.payment_intent as string).maybeSingle();
      await reconcileCharge(stripe, supabaseAdmin, await stripe.charges.retrieve(chargeId));
      if (recurring?.subscription_id) break;
      if (dispute.status === "lost") {
        await supabaseAdmin
          .from("orders")
          .update({
            status: "chargeback_lost",
            payout_status: "pending",
            payout_completed_at: null,
          })
          .eq("stripe_payment_intent_id", dispute.payment_intent as string);
      }
      break;
    }


    default:
      break;
  }
  const { error: eventError } = await supabaseAdmin.from("billing_events").upsert({ event_id: event.id, event_type: event.type }, { onConflict: "event_id", ignoreDuplicates: true });
  if (eventError) throw eventError;

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
  } catch (error) {
    console.error("[WEBHOOK] Processing failed", (error as Error).message);
    return new Response("Webhook processing failed", { status: 500, headers: corsHeaders });
  }
});
