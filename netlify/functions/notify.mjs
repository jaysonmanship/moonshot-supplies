// Posts request notifications to Slack via incoming webhook.
// Set SLACK_WEBHOOK_URL in Netlify env vars. If unset, this is a no-op.

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const webhook = process.env.SLACK_WEBHOOK_URL
  if (!webhook) return Response.json({ ok: true, skipped: 'no webhook configured' })

  let body
  try {
    body = await req.json()
  } catch {
    return new Response('Bad request', { status: 400 })
  }

  const { type, payload = {} } = body
  const { name, qty, location, vendor, by, notes } = payload

  let text
  if (type === 'urgent_request') {
    text = `:rotating_light: *OUT OF STOCK* — ${name} ×${qty} at *${location}* (${vendor})\nRequested by ${by}${notes ? ` — “${notes}”` : ''}`
  } else if (type === 'new_request') {
    text = `:package: New request: ${name} ×${qty} at ${location} (${vendor}) — ${by}${notes ? ` — “${notes}”` : ''}`
  } else {
    return new Response('Unknown type', { status: 400 })
  }

  await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  })

  return Response.json({ ok: true })
}
