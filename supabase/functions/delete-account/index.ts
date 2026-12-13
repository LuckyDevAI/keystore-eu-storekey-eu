// Eliminazione self-service dell'account (Apple 5.1.1(v)). Le righe fiscali (ordini) restano anonime.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s: number) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  const parsed = z.object({ confirm: z.literal("ELIMINA") }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Conferma mancante" }, 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return json({ error: "Non autenticato" }, 401);
  const id = user.id;

  // Dati personali non fiscali
  await admin.from("wishlist_items").delete().eq("user_id", id);
  await admin.from("support_chat_messages").delete().eq("user_id", id);
  await admin.from("agent_messages").delete().eq("user_id", id);
  await admin.from("agent_threads").delete().eq("user_id", id);

  const { error } = await admin.auth.admin.deleteUser(id);
  if (!error) return json({ ok: true, mode: "deleted" }, 200);

  // Ordini da conservare per legge bloccano la cancellazione: anonimizza e disattiva per sempre.
  await admin.from("profiles").update({ display_name: null, avatar_url: null }).eq("user_id", id);
  const { error: e2 } = await admin.auth.admin.updateUserById(id, {
    email: `deleted-${id}@deleted.invalid`,
    user_metadata: {},
    ban_duration: "876000h",
  });
  if (e2) { console.error(e2.message); return json({ error: "Eliminazione non riuscita" }, 500); }
  await admin.auth.admin.signOut(token).catch(() => {});
  await admin.from("audit_log").insert({ actor_id: id, action: "account_deleted_anonymized", target_type: "user", target_id: id, details: {} });
  return json({ ok: true, mode: "anonymized" }, 200);
});
