import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "npm:zod@3.25.76";
import { issueClaimToken, sendReceipt } from "./fulfill.ts";

export const checkoutBody = z.object({ product_id: z.string().uuid(), digital_waiver: z.literal(true) });
export const trustedOrigin = (req: Request) => {
  const origin = req.headers.get("origin") ?? "https://storekey.eu";
  const parsed = new URL(origin);
  if (parsed.origin !== origin || !(parsed.hostname === "storekey.eu" || parsed.hostname === "www.storekey.eu" || parsed.hostname === "storekey.lovable.app" || parsed.hostname === "localhost" || /^id-preview--[a-f0-9-]+\.lovable\.app$/.test(parsed.hostname))) throw new Error("Origine non consentita");
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") throw new Error("HTTPS obbligatorio");
  return origin;
};

export async function subscriptionCheckout(stripe: Stripe, db: SupabaseClient, product: any, user: { id: string; email?: string }, rate: number, origin: string) {
  z.object({ price: z.coerce.number().min(0.01).max(10000), currency: z.string().regex(/^[a-z]{3}$/i), vendor_id: z.string().uuid() }).parse(product);
  z.number().min(0).max(1).parse(rate);
  if (!product.billing_approved || product.delivery_type !== "saas" || !["month", "year"].includes(product.billing_interval)) throw new Error("Abbonamento non approvato");
  const { data: ongoing, error: readError } = await db.from("subscriptions").select("id").eq("buyer_id", user.id).eq("product_id", product.id).in("status", ["active", "trialing", "past_due", "unpaid", "incomplete"]);
  if (readError) throw readError;
  if (ongoing?.length) throw new Error("Hai già un abbonamento per questo prodotto: gestiscilo dalle tue licenze");
  const { data: mapping, error: mappingError } = await db.from("billing_customers").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (mappingError) throw mappingError;
  let customerId = mapping?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, metadata: { buyer_id: user.id } }, { idempotencyKey: `storekey-customer-${user.id}` });
    const { error } = await db.from("billing_customers").upsert({ user_id: user.id, stripe_customer_id: customer.id });
    if (error) throw error;
    customerId = customer.id;
  }
  // Each approved offer version gets a stable Stripe price; no shared sample plans.
  let priceId = product.stripe_price_id;
  if (!priceId) {
    const fingerprint = `${product.id}-${product.updated_at}-${Math.round(product.price * 100)}-${product.billing_interval}`;
    const price = await stripe.prices.create({ currency: product.currency.toLowerCase(), unit_amount: Math.round(product.price * 100), recurring: { interval: product.billing_interval }, product_data: { name: product.name, metadata: { product_id: product.id } } }, { idempotencyKey: `storekey-price-${fingerprint}` });
    const { data: saved, error } = await db.from("products").update({ stripe_price_id: price.id }).eq("id", product.id).eq("updated_at", product.updated_at).eq("billing_approved", true).select("id").maybeSingle();
    if (error || !saved) throw new Error("Offerta aggiornata: riprova il pagamento");
    priceId = price.id;
  }
  const metadata = { product_id: product.id, vendor_id: product.vendor_id, buyer_id: user.id, commission_rate: String(rate), digital_waiver: "true" };
  const session = await stripe.checkout.sessions.create({ mode: "subscription", customer: customerId, line_items: [{ price: priceId, quantity: 1 }], payment_method_types: ["card"], payment_method_options: { card: { request_three_d_secure: "automatic" } }, subscription_data: { metadata }, metadata, success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${origin}/store` });
  const { error } = await db.from("audit_log").insert({ actor_id: user.id, action: "subscription_checkout", target_type: "prodotto", target_id: product.id });
  if (error) throw error;
  return session;
}

export async function reconcileSubscription(stripe: Stripe, db: SupabaseClient, stripeId: string, sessionId?: string) {
  const subscription = await stripe.subscriptions.retrieve(stripeId);
  const meta = z.object({ product_id: z.string().uuid(), vendor_id: z.string().uuid(), buyer_id: z.string().uuid(), commission_rate: z.coerce.number().min(0).max(1) }).parse(subscription.metadata);
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const { data: customer } = await db.from("billing_customers").select("user_id").eq("stripe_customer_id", customerId).single();
  const { data: product } = await db.from("products").select("vendor_id").eq("id", meta.product_id).single();
  if (customer?.user_id !== meta.buyer_id || product?.vendor_id !== meta.vendor_id) throw new Error("Identità abbonamento non valida");
  const { error: saveError } = await db.from("subscriptions").upsert({ stripe_subscription_id: stripeId, stripe_customer_id: customerId, product_id: meta.product_id, vendor_id: meta.vendor_id, buyer_id: meta.buyer_id, commission_rate: meta.commission_rate, status: subscription.status, cancel_at_period_end: subscription.cancel_at_period_end, ...(sessionId ? { stripe_session_id: sessionId } : {}) }, { onConflict: "stripe_subscription_id" });
  if (saveError) throw saveError;
  const { data: stored, error } = await db.from("subscriptions").select("id,buyer_id,product_id").eq("stripe_subscription_id", stripeId).single();
  if (error || !stored) throw error ?? new Error("Abbonamento non trovato");
  return { subscription, stored };
}

export async function paidInvoice(stripe: Stripe, db: SupabaseClient, invoice: Stripe.Invoice, sessionId?: string) {
  invoice = await stripe.invoices.retrieve(invoice.id);
  const stripeId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
  if (!stripeId || invoice.status !== "paid" || !invoice.paid || invoice.amount_paid <= 0) return null;
  const { stored } = await reconcileSubscription(stripe, db, stripeId, sessionId);
  const lines = await stripe.invoices.listLineItems(invoice.id, { limit: 100 });
  const periods = lines.data.filter(line => line.type === "subscription" && !line.proration).map(line => line.period);
  if (periods.length !== 1 || lines.has_more) throw new Error("Fattura non compatibile con un singolo piano");
  const period = periods[0];
  const paymentIntent = typeof invoice.payment_intent === "string" ? invoice.payment_intent : invoice.payment_intent?.id ?? null;
  // Recover refund/dispute state before applying a paid invoice delivered late.
  if (paymentIntent) {
    const pi = await stripe.paymentIntents.retrieve(paymentIntent, { expand: ["latest_charge"] });
    const charge = pi.latest_charge as Stripe.Charge | null;
    if (charge) await reconcileCharge(stripe, db, charge);
  }
  const { data: orderId, error } = await db.rpc("apply_subscription_invoice", { p_subscription_id: stored.id, p_invoice_id: invoice.id, p_amount_cents: invoice.amount_paid, p_payment_intent: paymentIntent, p_start: new Date(period.start * 1000).toISOString(), p_end: new Date(period.end * 1000).toISOString(), p_paid_at: new Date((invoice.status_transitions.paid_at ?? invoice.created) * 1000).toISOString() });
  if (error) throw error;
  const { data: license } = await db.from("licenses").select("id,status,expires_at,billing_blocked").eq("subscription_id", stored.id).single();
  const accessible = license?.status === "active" && !license.billing_blocked && license.expires_at && new Date(license.expires_at).getTime() > Date.now();
  const claimToken = accessible ? await issueClaimToken(db, orderId, stored.buyer_id, license.id) : null;
  await sendReceipt(db, { customer_details: { email: invoice.customer_email }, currency: invoice.currency, amount_total: invoice.amount_paid } as Stripe.Checkout.Session, orderId, stored.product_id, stored.buyer_id);
  return { orderId, claimToken };
}

export async function fulfillSubscriptionSession(stripe: Stripe, db: SupabaseClient, session: Stripe.Checkout.Session) {
  const stripeId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!stripeId) return { status: "unpaid" };
  const { subscription } = await reconcileSubscription(stripe, db, stripeId, session.id);
  const invoiceId = typeof subscription.latest_invoice === "string" ? subscription.latest_invoice : subscription.latest_invoice?.id;
  if (!invoiceId) return { status: "unpaid" };
  const result = await paidInvoice(stripe, db, await stripe.invoices.retrieve(invoiceId), session.id);
  return { status: result ? "completed" : "unpaid", claim_token: result?.claimToken ?? undefined };
}

export async function reconcileCharge(stripe: Stripe, db: SupabaseClient, input: Stripe.Charge) {
  const charge = await stripe.charges.retrieve(input.id);
  const paymentIntent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!paymentIntent) return;
  const { data: order } = await db.from("orders").select("subscription_id").eq("stripe_payment_intent_id", paymentIntent).maybeSingle();
  const invoiceId = typeof charge.invoice === "string" ? charge.invoice : charge.invoice?.id;
  let recurring = !!order?.subscription_id;
  if (!recurring && invoiceId) {
    const invoice = await stripe.invoices.retrieve(invoiceId);
    const subId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
    if (subId) {
      const sub = await stripe.subscriptions.retrieve(subId);
      recurring = !!sub.metadata.buyer_id && !!sub.metadata.product_id;
    }
  }
  if (!recurring) return;
  let state: string | null = charge.refunded ? "refunded" : charge.amount_refunded > 0 ? "partially_refunded" : null;
  const disputes = await stripe.disputes.list({ payment_intent: paymentIntent, limit: 100 });
  if (disputes.data.some(d => d.status === "lost")) state = "chargeback_lost";
  else if (disputes.data.some(d => !["won", "warning_closed"].includes(d.status))) state = "disputed";
  const { error } = await db.rpc("reconcile_billing_charge", { p_payment_intent: paymentIntent, p_status: state });
  if (error) throw error;
}