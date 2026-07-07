import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, vendorLabel } from '../supabase.js'

const VENDOR_HOME = {
  amazon: 'https://www.amazon.com',
  uline: 'https://www.uline.com',
  instacart: 'https://www.instacart.com',
  other: null
}

export default function OrderPrep({ locations }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('requests')
      .select('*, items(name, product_url), profiles!requests_requested_by_fkey(full_name, email)')
      .eq('status', 'approved')
      .order('created_at')
    setRows(data || [])
  }, [])

  useEffect(() => { load() }, [load])

  const groups = useMemo(() => {
    if (!rows) return []
    const out = []
    for (const loc of locations) {
      const locRows = rows.filter((r) => r.location_id === loc.id)
      if (!locRows.length) continue
      const vendors = {}
      for (const r of locRows) (vendors[r.vendor || 'other'] ||= []).push(r)
      out.push({ loc, vendors })
    }
    return out
  }, [rows, locations])

  const markOrdered = async (ids) => {
    setBusy(true)
    const { error } = await supabase
      .from('requests')
      .update({ status: 'ordered', ordered_at: new Date().toISOString() })
      .in('id', ids)
    setBusy(false)
    if (!error) setRows((rs) => rs.filter((r) => !ids.includes(r.id)))
  }

  if (rows === null) return <div className="card"><div className="spinner" /></div>

  return (
    <div className="stack">
      <div className="card">
        <h2>Ready to order</h2>
        <p className="muted">Approved requests, grouped by location and store. Open the links, add to cart, then mark ordered.</p>
        {groups.length === 0 && <div className="empty-hint">Nothing approved and waiting. 🎉</div>}
      </div>

      {groups.map(({ loc, vendors }) => (
        <div key={loc.id} className="card">
          <h3 className="loc-title">{loc.name}</h3>
          {Object.entries(vendors).map(([vendor, list]) => (
            <div key={vendor} className="vendor-group">
              <div className="vendor-head">
                <span className="vendor-name">
                  {vendorLabel(vendor)}
                  {VENDOR_HOME[vendor] && (
                    <> · <a href={VENDOR_HOME[vendor]} target="_blank" rel="noreferrer">open store</a></>
                  )}
                </span>
                <button className="btn btn-ghost" disabled={busy} onClick={() => markOrdered(list.map((r) => r.id))}>
                  Mark all ordered
                </button>
              </div>
              {list.map((r) => {
                const url = r.items?.product_url || r.custom_url
                const name = r.items?.name || r.custom_name
                return (
                  <div key={r.id} className="list-row">
                    <div className="list-main">
                      <div>
                        {url ? <a href={url} target="_blank" rel="noreferrer"><strong>{name}</strong></a> : <strong>{name}</strong>}
                        <span className="muted"> ×{r.qty}</span>
                      </div>
                      <div className="muted small">
                        asked by {r.profiles?.full_name || r.profiles?.email}
                        {r.notes ? ` · “${r.notes}”` : ''}
                      </div>
                    </div>
                    <button className="btn btn-ghost" disabled={busy} onClick={() => markOrdered([r.id])}>
                      Ordered ✓
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
