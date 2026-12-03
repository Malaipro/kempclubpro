// Bitrix24 referral webhook (STUB / заготовка)
//
// Синхронизирует метаданные заявки. Оплату интенсива подтверждает администратор.

// Безопасность: запрос должен содержать заголовок X-Bitrix-Secret, совпадающий
// с секретом BITRIX_WEBHOOK_SECRET. Пока секрет не настроен — функция отвечает 501.

import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

interface BitrixPayload {
  bitrix_lead_id?: string
  bitrix_deal_id?: string
  bitrix_status?: string
  phone?: string
  email?: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status,
    })

  try {
    const secret = Deno.env.get('BITRIX_WEBHOOK_SECRET')
    if (!secret) {
      return json(
        { ok: false, error: 'not_configured', message: 'Интеграция с Битрикс24 ещё не настроена (нет BITRIX_WEBHOOK_SECRET).' },
        501,
      )
    }

    if (req.headers.get('X-Bitrix-Secret') !== secret) {
      return json({ ok: false, error: 'unauthorized' }, 401)
    }

    const payload = (await req.json().catch(() => ({}))) as BitrixPayload
    const { bitrix_lead_id, bitrix_deal_id, bitrix_status, phone, email } = payload

    if (!bitrix_lead_id && !phone && !email) {
      return json({ ok: false, error: 'missing_identifier' }, 400)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Find the referral lead by available identifiers
    let query = supabase.from('referral_leads').select('id').limit(2)
    if (bitrix_lead_id) {
      query = query.eq('bitrix_lead_id', bitrix_lead_id)
    } else if (phone) {
      query = query.eq('phone', phone)
    } else if (email) {
      query = query.eq('email', email)
    }

    const { data: leads, error: findErr } = await query
    if (findErr) throw findErr
    if ((leads?.length ?? 0) > 1) return json({ ok: false, error: 'ambiguous_lead' }, 409)
    const lead = leads?.[0]

    if (!lead) {
      return json({ ok: false, error: 'lead_not_found' }, 404)
    }

    const { error: updateErr } = await supabase
      .from('referral_leads')
      .update({
        ...(bitrix_lead_id ? { bitrix_lead_id } : {}),
        ...(bitrix_deal_id ? { bitrix_deal_id } : {}),
        ...(bitrix_status ? { bitrix_status } : {}),
        bitrix_synced_at: new Date().toISOString(),
      })
      .eq('id', lead.id)
    if (updateErr) throw updateErr
    return json({ ok: true, lead_id: lead.id, awarded: false })
  } catch (e) {
    console.error('bitrix-referral-webhook error:', e)
    return json({ ok: false, error: String(e) }, 500)
  }
})
