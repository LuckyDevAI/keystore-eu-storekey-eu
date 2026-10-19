// Logica condivisa di completamento ordine (idempotente) usata dal webhook Stripe
// e dalla funzione verify-payment chiamata dalla pagina di successo.
import type Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { sendTemplateEmail } from "./transactional-email-templates/send-email.ts";

export async function fulfillSession(
  stripe: Stripe,
  supabaseAdmin: SupabaseClient,
  session: Stripe.Checkout.Session,
): Promise<{ status: string; license_key?: string; claim_token?: string }> {
  if (session.payment_status !== "paid") {
    return { status: "unpaid" };
  }

  const productId = session.metadata?.product_id;
  const vendorId = session.metadata?.vendor_id;
  const buyerId = session.metadata?.buyer_id;

  if (!productId || !vendorId || !buyerId) {
    console.error("[FULFILL] Metadata mancante sulla sessione", session.id);
    return { status: "missing_metadata" };
  }

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, status, payout_status, license_key_delivered")
    .eq("stripe_session_id", session.id)
    .maybeSingle();

  if (!order) {
    console.error("[FULFILL] Ordine non trovato per la sessione", session.id);
    return { status: "order_not_found" };
  }

  // Già completato: emettiamo (o riusiamo) un token di ritiro, senza duplicare nulla.
  if (order.status === "completed" && order.license_key_delivered) {
    const claimToken = await issueClaimToken(supabaseAdmin, order.id, buyerId);
    return {
      status: "already_completed",
      license_key: order.license_key_delivered,
      claim_token: claimToken ?? undefined,
    };
  }

  const paymentIntentId = typeof session.payment_intent === "string"
    ? session.payment_intent
    : session.payment_intent?.id ?? null;

  // Determina se Stripe ha eseguito lo split automatico verso il venditore.
  let transferId: string | null = null;
  let payoutStatus = "owed";
  if (paymentIntentId) {
    try {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId, {
        expand: ["latest_charge"],
      });
      const charge = pi.latest_charge as Stripe.Charge | null;
      if (charge?.transfer) {
        transferId = typeof charge.transfer === "string" ? charge.transfer : charge.transfer.id;
        payoutStatus = "auto_transferred";
      } else if (pi.transfer_data?.destination) {
        payoutStatus = "auto_transferred";
      }
    } catch (err) {
      console.error("[FULFILL] Impossibile leggere il payment intent:", (err as Error).message);
    }
  }

  await supabaseAdmin
    .from("orders")
    .update({
      status: "completed",
      stripe_payment_intent_id: paymentIntentId,
      stripe_transfer_id: transferId,
      payout_status: payoutStatus,
      paid_at: new Date().toISOString(),
      payout_completed_at: payoutStatus === "auto_transferred" ? new Date().toISOString() : null,
    })
    .eq("id", order.id);

  // Crea la licenza solo se non esiste già per questo ordine.
  let { data: license } = await supabaseAdmin
    .from("licenses")
    .select("id, license_key")
    .eq("order_id", order.id)
    .maybeSingle();

  if (!license) {
    const { data: created, error: licError } = await supabaseAdmin
      .from("licenses")
      .insert({
        order_id: order.id,
        product_id: productId,
        vendor_id: vendorId,
        buyer_id: buyerId,
        status: "active",
        license_type: "perpetual",
      })
      .select("id, license_key")
      .single();

    if (licError) {
      console.error("[FULFILL] Errore creazione licenza:", licError);
      return { status: "license_error" };
    }
    license = created;

    // Audit trail: emissione della licenza (la chiave non viene mai registrata).
    await supabaseAdmin.from("audit_log").insert({
      actor_id: buyerId,
      action: "license_issued",
      target_type: "licenza",
      target_id: license.id,
      details: { order_id: order.id, product_id: productId, vendor_id: vendorId },
    });
  }

  await supabaseAdmin
    .from("orders")
    .update({ license_key_delivered: license.license_key })
    .eq("id", order.id);

  const claimToken = await issueClaimToken(supabaseAdmin, order.id, buyerId, license.id);

  await sendReceipt(supabaseAdmin, session, order.id, productId, buyerId);

  return {
    status: "completed",
    license_key: license.license_key,
    claim_token: claimToken ?? undefined,
  };
}

/**
 * Crea un token di ritiro monouso (valido 2 ore) per la licenza dell'ordine.
 * La chiave non viene mai esposta al client prima del riscatto del token.
 * Se esiste già un token valido e non usato, lo riutilizza.
 */
export async function issueClaimToken(
  supabaseAdmin: SupabaseClient,
  orderId: string,
  buyerId: string,
  licenseId?: string,
): Promise<string | null> {
  let resolvedLicenseId = licenseId;

  if (!resolvedLicenseId) {
    const { data: lic } = await supabaseAdmin
      .from("licenses")
      .select("id")
      .eq("order_id", orderId)
      .maybeSingle();
    resolvedLicenseId = lic?.id;
  }
  if (!resolvedLicenseId) return null;

  const { data: existing } = await supabaseAdmin
    .from("license_claim_tokens")
    .select("token, expires_at, used_at")
    .eq("license_id", resolvedLicenseId)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (existing?.token) return existing.token;

  const { data: created, error } = await supabaseAdmin
    .from("license_claim_tokens")
    .insert({
      license_id: resolvedLicenseId,
      order_id: orderId,
      buyer_id: buyerId,
      expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    })
    .select("token")
    .single();

  if (error) {
    console.error("[FULFILL] Errore creazione token di ritiro:", error);
    return null;
  }
  return created.token;
}

/** Ricevuta d'acquisto (senza chiave). Idempotente per ordine; un errore non blocca l'ordine. */
export async function sendReceipt(
  supabaseAdmin: SupabaseClient,
  session: Stripe.Checkout.Session,
  orderId: string,
  productId: string,
  buyerId: string,
) {
  try {
    let email = session.customer_details?.email ?? null;
    if (!email) {
      const { data } = await supabaseAdmin.auth.admin.getUserById(buyerId);
      email = data?.user?.email ?? null;
    }
    if (!email) return;
    const { data: product } = await supabaseAdmin.from("products").select("name").eq("id", productId).maybeSingle();
    const amount = new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: (session.currency ?? "eur").toUpperCase(),
    }).format((session.amount_total ?? 0) / 100);
    const result = await sendTemplateEmail("purchase-receipt", email, {
      templateData: {
        productName: product?.name,
        amount,
        orderId: orderId.slice(0, 8).toUpperCase(),
        date: new Date().toLocaleDateString("it-IT"),
      },
      idempotencyKey: `purchase-receipt-${orderId}`,
    });
    if (!result.sent) console.log("[FULFILL] Ricevuta non inviata: destinatario disiscritto");
  } catch (err) {
    console.error("[FULFILL] Errore invio ricevuta:", (err as Error).message);
  }
}
