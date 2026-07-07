import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

export const VENDORS = [
  { value: 'amazon', label: 'Amazon' },
  { value: 'uline', label: 'Uline' },
  { value: 'instacart', label: 'Instacart (Costco/Meijer)' },
  { value: 'other', label: 'Other' }
]

export const vendorLabel = (v) => VENDORS.find((x) => x.value === v)?.label || v

export async function notifySlack(type, payload) {
  try {
    await fetch('/.netlify/functions/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload })
    })
  } catch (e) {
    // notifications are best-effort; never block the user
    console.warn('slack notify failed', e)
  }
}
