// Scheduled Monday 12:00 UTC (see netlify.toml).
// Posts a summary of pending requests so Amanda knows the weekly batch is ready.

import { createClient } from '@supabase/supabase-js'

export default async () => {
  const webhook = process.env.SLACK_WEBHOOK_URL
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!webhook || !url || !key) return new Response('Not configured', { status: 200 })

  const supabase = createClient(url, key)

  const { data: pending } = await supabase
    .from('requests')
    .select('qty, urgent, vendor, custom_name, location_id, items(name), locations(name)')
    .eq('status', 'pending')

  const { data: approved } = await supabase
    .from('requests')
    .select('id')
    .eq('status', 'approved')

  if (!pending?.length && !approved?.length) {
    await post(webhook, ':white_check_mark: Weekly supplies check: nothing pending this week.')
    return new Response('ok')
  }

  const byLoc = {}
  for (const r of pending || []) {
    const loc = r.locations?.name || 'Unknown'
    ;(byLoc[loc] ||= []).push(`• ${r.items?.name || r.custom_name} ×${r.qty}${r.urgent ? ' :rotating_light:' : ''}`)
  }

  let text = `:clipboard: *Weekly supplies batch is ready for review* — ${pending?.length || 0} pending request(s)`
  if (approved?.length) text += `, ${approved.length} approved & waiting to be ordered`
  text += '\n'
  for (const [loc, lines] of Object.entries(byLoc)) {
    text += `\n*${loc}*\n${lines.join('\n')}\n`
  }
  text += `\nReview: ${process.env.URL || ''}`

  await post(webhook, text)
  return new Response('ok')
}

async function post(webhook, text) {
  await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  })
}
