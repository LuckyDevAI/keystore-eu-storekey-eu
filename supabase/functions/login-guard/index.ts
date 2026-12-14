// Server-side password sign-in with lockout: failures are recorded only after a real failed attempt.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
import { z } from "npm:zod@3.25.76";

const Body = z.object({ email: z.string().email().max(320), password: z.string().min(1).max(512) });
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Dati non validi", fields: parsed.error.flatten().fieldErrors }, 400);
  const { email, password } = parsed.data;
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: locked } = await admin.rpc("login_lock_minutes", { p_email: email });
  if (typeof locked === "number" && locked > 0) return json({ locked_minutes: locked });
  const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    await admin.rpc("record_login_failure", { p_email: email });
    return json({ error: error?.message ?? "Credenziali non valide" });
  }
  await admin.rpc("reset_login_failures", { p_email: email });
  return json({ session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } });
});
