import React, { useEffect, useState } from 'react'
import { supabase, vendorLabel } from '../supabase.js'

const STATUS_META = {
  pending: { label: 'Pending', cls: 'badge-pending' },
  approved: { label: 'Approved', cls: 'badge-approved' },
  declined: { label: 'Declined', cls: 'badge-declined' },
  ordered: { label: 'Ordered', cls: 'badge-ordered' }
}

export default function RequestList({ profile, locations }) {
  const [rows, setRows] = useState(null)
  const [mineOnly, setMineOnly] = useState(false)

  useEffect(() => {
    let q = supabase
      .from('requests')
      .select('*, items(name, product_url), profiles!requests_requested_by_fkey(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(100)
    if (mineOnly) q = q.eq('requested_by', profile.id)
    q.then(({ data }) => setRows(data || []))
  }, [mineOnly, profile.id])

  const locName = (id) => locations.find((l) => l.id === id)?.name || ''

  return (
    <div className="card">
      <div className="card-head">
        <h2>Requests</h2>
        <label className="check-inline">
          <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
          Just mine
        </label>
      </div>
      {rows === null ? (
        <div className="spinner" />
      ) : rows.length === 0 ? (
        <div className="empty-hint">Nothing here yet.</div>
      ) : (
        <div className="list">
          {rows.map((r) => {
            const meta = STATUS_META[r.status]
            const name = r.items?.name || r.custom_name
            return (
              <div key={r.id} className={`list-row ${r.urgent && r.status === 'pending' ? 'row-urgent' : ''}`}>
                <div className="list-main">
                  <div>
                    <strong>{name}</strong> <span className="muted">×{r.qty}</span>
                    {r.urgent && r.status === 'pending' && <span className="badge badge-urgent">OUT</span>}
                  </div>
                  <div className="muted small">
                    {locName(r.location_id)} · {vendorLabel(r.vendor)} · {r.profiles?.full_name || r.profiles?.email} ·{' '}
                    {new Date(r.created_at).toLocaleDateString()}
                    {r.notes ? ` · “${r.notes}”` : ''}
                  </div>
                </div>
                <span className={`badge ${meta.cls}`}>{meta.label}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
