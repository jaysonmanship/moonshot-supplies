import React, { useCallback, useEffect, useState } from 'react'
import { supabase, vendorLabel } from '../supabase.js'

export default function Approvals({ profile, locations, onChange }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState(null)

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('requests')
      .select('*, items(name), profiles!requests_requested_by_fkey(full_name, email)')
      .eq('status', 'pending')
      .order('urgent', { ascending: false })
      .order('created_at')
    setRows(data || [])
  }, [])

  useEffect(() => { load() }, [load])

  const locName = (id) => locations.find((l) => l.id === id)?.name || ''

  const setQty = (id, qty) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, qty } : r)))

  const setAddToCatalog = (id, v) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, add_to_catalog: v } : r)))

  const decide = async (row, approve) => {
    setBusy(row.id)
    let itemId = row.item_id

    // New item Amanda wants to keep: create the catalog entry first
    if (approve && !itemId && row.add_to_catalog) {
      const { data: newItem, error } = await supabase
        .from('items')
        .insert({
          name: row.custom_name,
          vendor: row.vendor || 'other',
          product_url: row.custom_url,
          default_qty: Math.max(1, Number(row.qty) || 1),
          created_by: profile.id
        })
        .select()
        .single()
      if (!error && newItem) itemId = newItem.id
    }

    const { error } = await supabase
      .from('requests')
      .update({
        status: approve ? 'approved' : 'declined',
        qty: Math.max(1, Number(row.qty) || 1),
        item_id: itemId,
        add_to_catalog: row.add_to_catalog || false,
        reviewed_by: profile.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', row.id)

    setBusy(null)
    if (!error) {
      setRows((rs) => rs.filter((r) => r.id !== row.id))
      onChange?.()
    }
  }

  if (rows === null) return <div className="card"><div className="spinner" /></div>

  return (
    <div className="card">
      <h2>Waiting for approval</h2>
      {rows.length === 0 ? (
        <div className="empty-hint">All caught up. 🎉</div>
      ) : (
        <div className="list">
          {rows.map((r) => (
            <div key={r.id} className={`approval-row ${r.urgent ? 'row-urgent' : ''}`}>
              <div className="list-main">
                <div>
                  <strong>{r.items?.name || r.custom_name}</strong>
                  {r.urgent && <span className="badge badge-urgent">OUT</span>}
                  {!r.item_id && <span className="badge badge-new">new item</span>}
                </div>
                <div className="muted small">
                  {locName(r.location_id)} · {vendorLabel(r.vendor)} · {r.profiles?.full_name || r.profiles?.email}
                  {r.notes ? ` · “${r.notes}”` : ''}
                  {r.custom_url && (
                    <> · <a href={r.custom_url} target="_blank" rel="noreferrer">link</a></>
                  )}
                </div>
                {!r.item_id && (
                  <label className="check-inline small">
                    <input
                      type="checkbox"
                      checked={r.add_to_catalog || false}
                      onChange={(e) => setAddToCatalog(r.id, e.target.checked)}
                    />
                    Add to catalog for next time
                  </label>
                )}
              </div>
              <div className="approval-actions">
                <input
                  className="qty-input"
                  type="number"
                  min="1"
                  value={r.qty}
                  onChange={(e) => setQty(r.id, e.target.value)}
                />
                <button className="btn btn-primary" disabled={busy === r.id} onClick={() => decide(r, true)}>
                  Approve
                </button>
                <button className="btn btn-ghost" disabled={busy === r.id} onClick={() => decide(r, false)}>
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
