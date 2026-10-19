// Riscatto del token di ritiro: restituisce la chiave di licenza una sola volta.
// La chiave non è mai leggibile dal client prima del riscatto.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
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
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Non autenticato" }, 401);
    const jwt = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(jwt);
    if (authError || !user) return json({ error: "Non autenticato" }, 401);

    const body = await req.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!token || token.length > 200 || !/^[a-f0-9]+$/i.test(token)) {
      return json({ error: "Codice di ritiro non valido" }, 400);
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Anti brute force: max 10 tentativi di ritiro per utente nell'ultima ora.
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count: recentAttempts } = await supabaseAdmin
      .from("audit_log")
      .select("id", { count: "exact", head: true })
      .eq("actor_id", user.id)
      .eq("action", "license_claim_attempt")
      .gte("created_at", oneHourAgo);

    if ((recentAttempts ?? 0) >= 10) {
      await supabaseAdmin.from("audit_log").insert({
        actor_id: user.id,
        action: "license_claim_blocked",
        target_type: "ritiro",
        details: { attempts: recentAttempts },
      });
      return json(
        { error: "Troppi tentativi di ritiro. Riprova più tardi o apri un ticket di assistenza." },
        429,
      );
    }

    await supabaseAdmin.from("audit_log").insert({
      actor_id: user.id,
      action: "license_claim_attempt",
      target_type: "ritiro",
    });

    const { data: claim } = await supabaseAdmin
      .from("license_claim_tokens")
      .select("id, license_id, buyer_id, expires_at, used_at")
      .eq("token", token)
      .maybeSingle();

    // Non riveliamo se il token esiste: risposta identica per token altrui.
    if (!claim || claim.buyer_id !== user.id) {
      return json({ error: "Codice di ritiro non valido" }, 404);
    }
    if (claim.used_at) {
      return json({ error: "Questo link di ritiro è già stato usato" }, 410);
    }
    if (new Date(claim.expires_at).getTime() < Date.now()) {
      return json({ error: "Questo link di ritiro è scaduto" }, 410);
    }

    const { data: license } = await supabaseAdmin
      .from("licenses")
      .select("id, license_key, product_id, status, expires_at, billing_blocked")
      .eq("id", claim.license_id)
      .maybeSingle();

    if (!license) return json({ error: "Licenza non trovata" }, 404);
    if (license.status !== "active" || license.billing_blocked || (license.expires_at && new Date(license.expires_at).getTime() <= Date.now())) return json({ error: "Licenza non attiva: controlla il pagamento o contatta l'assistenza" }, 403);

    // Consuma il token (monouso) e registra il ritiro.
    const { data: burned, error: burnError } = await supabaseAdmin
      .from("license_claim_tokens")
      .update({ used_at: new Date().toISOString() })
      .eq("id", claim.id)
      .is("used_at", null).select("id").maybeSingle();

    if (burnError) return json({ error: "Ritiro non completato" }, 500);
    if (!burned) return json({ error: "Questo link è già stato usato" }, 410);

    await supabaseAdmin.from("license_activity").insert({
      license_id: license.id,
      action: "key_claimed",
      performed_by: user.id,
      notes: "Chiave ritirata tramite link temporaneo",
    });

    await supabaseAdmin.from("audit_log").insert({
      actor_id: user.id,
      action: "license_claimed",
      target_type: "licenza",
      target_id: license.id,
    });

    const { data: product } = await supabaseAdmin
      .from("products")
      .select("name")
      .eq("id", license.product_id)
      .maybeSingle();

    return json({
      license_key: license.license_key,
      product_name: product?.name ?? null,
      status: license.status,
    });
  } catch (error) {
    console.error("[CLAIM-LICENSE-KEY]", (error as Error).message);
    return json({ error: "Errore durante il ritiro" }, 500);
  }
});
