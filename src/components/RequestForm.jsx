import React, { useMemo, useState } from 'react'
import { supabase, VENDORS, notifySlack, vendorLabel } from '../supabase.js'

export default function RequestForm({ profile, locations, items, onSubmitted }) {
  const [mode, setMode] = useState('catalog') // 'catalog' | 'new'
  const [search, setSearch] = useState('')
  const [selectedItem, setSelectedItem] = useState(null)
  const [customName, setCustomName] = useState('')
  const [customUrl, setCustomUrl] = useState('')
  const [vendor, setVendor] = useState('amazon')
  const [qty, setQty] = useState(1)
  const [locationId, setLocationId] = useState(() => Number(localStorage.getItem('ms_location')) || '')
  const [urgent, setUrgent] = useState(false)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((i) => i.name.toLowerCase().includes(q))
  }, [items, search])

  const pickItem = (item) => {
    setSelectedItem(item)
    setQty(item.default_qty || 1)
  }

  const reset = () => {
    setSelectedItem(null); setCustomName(''); setCustomUrl(''); setQty(1)
    setUrgent(false); setNotes(''); setSearch(''); setError('')
  }

  const submit = async () => {
    setError('')
    if (!locationId) return setError('Pick a location.')
    if (mode === 'catalog' && !selectedItem) return setError('Pick an item from the list, or switch to "Something new".')
    if (mode === 'new' && !customName.trim()) return setError('Give the item a name.')

    setSaving(true)
    const row = {
      item_id: mode === 'catalog' ? selectedItem.id : null,
      custom_name: mode === 'new' ? customName.trim() : null,
      custom_url: mode === 'new' ? customUrl.trim() || null : null,
      vendor: mode === 'catalog' ? selectedItem.vendor : vendor,
      qty: Math.max(1, Number(qty) || 1),
      location_id: Number(locationId),
      urgent,
      notes: notes.trim() || null,
      requested_by: profile.id
    }
    const { error: err } = await supabase.from('requests').insert(row)
    setSaving(false)
    if (err) return setError(err.message)

    localStorage.setItem('ms_location', String(locationId))
    const locName = locations.find((l) => l.id === Number(locationId))?.name || ''
    notifySlack(urgent ? 'urgent_request' : 'new_request', {
      name: mode === 'catalog' ? selectedItem.name : customName.trim(),
      qty: row.qty,
      location: locName,
      vendor: vendorLabel(row.vendor),
      by: profile.full_name || profile.email,
      notes: row.notes
    })
    reset()
    onSubmitted?.()
  }

  return (
    <div className="card">
      <h2>What do we need?</h2>

      <div className="seg">
        <button className={`seg-btn ${mode === 'catalog' ? 'active' : ''}`} onClick={() => setMode('catalog')}>
          From our usual list
        </button>
        <button className={`seg-btn ${mode === 'new' ? 'active' : ''}`} onClick={() => setMode('new')}>
          Something new
        </button>
      </div>

      {mode === 'catalog' ? (
        <div className="field">
          <label>Item</label>
          {selectedItem ? (
            <div className="picked-item">
              <div>
                <strong>{selectedItem.name}</strong>
                <span className="muted"> · {vendorLabel(selectedItem.vendor)}{selectedItem.unit ? ` · ${selectedItem.unit}` : ''}</span>
              </div>
              <button className="btn btn-ghost" onClick={() => setSelectedItem(null)}>Change</button>
            </div>
          ) : (
            <>
              <input placeholder="Search the catalog…" value={search} onChange={(e) => setSearch(e.target.value)} />
              <div className="item-picker">
                {filtered.length === 0 && (
                  <div className="empty-hint">
                    {items.length === 0
                      ? 'The catalog is empty so far — use "Something new" and it can be added.'
                      : 'No match. Try "Something new" instead.'}
                  </div>
                )}
                {filtered.slice(0, 30).map((i) => (
                  <button key={i.id} className="item-row" onClick={() => pickItem(i)}>
                    <span>{i.name}</span>
                    <span className="muted">{vendorLabel(i.vendor)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="field">
            <label>Item name</label>
            <input placeholder="e.g. 3-inch packing tape" value={customName} onChange={(e) => setCustomName(e.target.value)} />
          </div>
          <div className="field">
            <label>Link (optional, helps a lot)</label>
            <input placeholder="https://…" value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} />
          </div>
          <div className="field">
            <label>Where do we buy it?</label>
            <select value={vendor} onChange={(e) => setVendor(e.target.value)}>
              {VENDORS.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
            </select>
          </div>
        </>
      )}

      <div className="row">
        <div className="field">
          <label>Quantity</label>
          <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <div className="field">
          <label>Location</label>
          <select value={locationId} onChange={(e) => setLocationId(e.target.value)}>
            <option value="">Pick one…</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </div>

      <label className="urgent-toggle">
        <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
        <span><strong>We're OUT of this</strong> — flag it for immediate attention</span>
      </label>

      <div className="field">
        <label>Notes (optional)</label>
        <input placeholder="Anything the buyer should know" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      {error && <div className="error">{error}</div>}

      <button className="btn btn-primary btn-lg" disabled={saving} onClick={submit}>
        {saving ? 'Submitting…' : urgent ? 'Submit urgent request' : 'Add to this week’s list'}
      </button>
    </div>
  )
}
