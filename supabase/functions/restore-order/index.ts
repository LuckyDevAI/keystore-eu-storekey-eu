// Ripristino di un acquisto fatto con un altro account StoreKey.
// Richiede codice ordine + email dell'account originale; trasferisce ordine e licenze.
// Abbonamenti esclusi: il cliente Stripe resta legato all'account che ha pagato.
import { createClient } from "npm:@supabase/supabase-js@2";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
import { z } from "npm:zod@3.23.8";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Body = z.object({
  order_id: z.string().uuid(),
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(200),
});

const GENERIC = "Codice ordine o email non corrispondono.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!);
    const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    if (!jwt) return json({ error: "Non autenticato" }, 401);
    const { data: { user } } = await anon.auth.getUser(jwt);
    if (!user) return json({ error: "Non autenticato" }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Inserisci un codice ordine e un'email validi." }, 400);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Anti-enumerazione: max 5 tentativi ogni 10 minuti per account.
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await admin.from("audit_log").select("id", { count: "exact", head: true })
      .eq("actor_id", user.id).eq("action", "order_restore_attempt").gte("created_at", since);
    if ((count ?? 0) >= 5) return json({ error: "Troppi tentativi. Riprova tra 10 minuti." }, 429);
    await admin.from("audit_log").insert({ actor_id: user.id, action: "order_restore_attempt", target_type: "ordine", target_id: parsed.data.order_id });

    const { data: order } = await admin.from("orders")
      .select("id, buyer_id, status, subscription_id").eq("id", parsed.data.order_id).maybeSingle();
    if (!order) return json({ error: GENERIC }, 404);
    if (order.buyer_id === user.id) return json({ error: "Questo ordine è già nel tuo account." }, 409);

    const { data: owner } = await admin.auth.admin.getUserById(order.buyer_id);
    const ownerEmail = owner?.user?.email?.toLowerCase();
    if (!ownerEmail || ownerEmail !== parsed.data.email.toLowerCase()) return json({ error: GENERIC }, 404);
    // Prova di possesso: password dell'account originale (verificata e poi disconnessa).
    const proof = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });
    const { data: signIn, error: signErr } = await proof.auth.signInWithPassword({ email: ownerEmail, password: parsed.data.password });
    if (signErr || signIn.user?.id !== order.buyer_id) return json({ error: GENERIC }, 404);
    await proof.auth.signOut().catch(() => {});

    if (order.subscription_id) {
      return json({ error: "Gli abbonamenti non si possono trasferire: apri un ticket di assistenza." }, 422);
    }
    if (order.status !== "completed") {
      return json({ error: "Questo ordine non è attivo (rimborsato o contestato)." }, 422);
    }

    const { error: e1 } = await admin.from("orders").update({ buyer_id: user.id }).eq("id", order.id).eq("buyer_id", order.buyer_id);
    if (e1) throw e1;
    const { error: e2 } = await admin.from("licenses").update({ buyer_id: user.id }).eq("order_id", order.id);
    if (e2) throw e2;

    await admin.from("audit_log").insert({
      actor_id: user.id, action: "order_restored", target_type: "ordine", target_id: order.id,
      details: { from_user: order.buyer_id },
    });
    return json({ ok: true });
  } catch (e) {
    console.error("restore-order", e);
    return json({ error: "Ripristino non riuscito. Riprova più tardi." }, 500);
  }
});
