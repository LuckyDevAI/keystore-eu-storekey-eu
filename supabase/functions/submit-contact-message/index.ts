import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3.23.8'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'

const Body = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(4000),
})

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Metodo non consentito' }, 405)

  let raw: unknown
  try { raw = await req.json() } catch { return json({ error: 'JSON non valido' }, 400) }
  const parsed = Body.safeParse(raw)
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)
  const data = { ...parsed.data, email: parsed.data.email.toLowerCase() }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  // Limite anti-abuso: max 3 messaggi all'ora per indirizzo email.
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count } = await admin.from('contact_messages').select('id', { count: 'exact', head: true })
    .eq('email', data.email).gte('created_at', since)
  if ((count ?? 0) >= 3) return json({ error: 'Troppi messaggi, riprova più tardi.' }, 429)

  const { data: row, error } = await admin.from('contact_messages').insert(data).select('id').single()
  if (error) {
    console.error('[CONTACT] insert', error.code, error.message)
    return json({ error: 'Invio non riuscito' }, 500)
  }

  try {
    await sendTemplateEmail('contact-notification', 'info@mailcripty.com', {
      templateData: data,
      idempotencyKey: `contact-notify-${row.id}`,
      replyTo: data.email,
    })
  } catch (e) {
    // Il messaggio è salvato comunque: l'avviso email è un extra.
    console.error('[CONTACT] email', (e as Error).message)
  }

  return json({ ok: true })
})
