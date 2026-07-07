import React, { useState } from 'react'
import { supabase, VENDORS, vendorLabel } from '../supabase.js'

const EMPTY = { name: '', vendor: 'amazon', product_url: '', unit: '', default_qty: 1 }

export default function Catalog({ profile, items, onChange }) {
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const startEdit = (item) => {
    setEditingId(item.id)
    setForm({
      name: item.name,
      vendor: item.vendor,
      product_url: item.product_url || '',
      unit: item.unit || '',
      default_qty: item.default_qty || 1
    })
  }

  const save = async () => {
    setError('')
    if (!form.name.trim()) return setError('Name is required.')
    setSaving(true)
    const row = {
      name: form.name.trim(),
      vendor: form.vendor,
      product_url: form.product_url.trim() || null,
      unit: form.unit.trim() || null,
      default_qty: Math.max(1, Number(form.default_qty) || 1)
    }
    const { error: err } = editingId
      ? await supabase.from('items').update(row).eq('id', editingId)
      : await supabase.from('items').insert({ ...row, created_by: profile.id })
    setSaving(false)
    if (err) return setError(err.message)
    setForm(EMPTY)
    setEditingId(null)
    onChange?.()
  }

  const deactivate = async (item) => {
    await supabase.from('items').update({ active: false }).eq('id', item.id)
    onChange?.()
  }

  return (
    <div className="stack">
      <div className="card">
        <h2>{editingId ? 'Edit item' : 'Add a catalog item'}</h2>
        <div className="row">
          <div className="field grow">
            <label>Name</label>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. 12oz coffee cups (case of 1000)" />
          </div>
          <div className="field">
            <label>Store</label>
            <select value={form.vendor} onChange={(e) => set('vendor', e.target.value)}>
              {VENDORS.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
            </select>
          </div>
        </div>
        <div className="row">
          <div className="field grow">
            <label>Product link</label>
            <input value={form.product_url} onChange={(e) => set('product_url', e.target.value)} placeholder="https://…" />
          </div>
          <div className="field">
            <label>Unit</label>
            <input value={form.unit} onChange={(e) => set('unit', e.target.value)} placeholder="case, box…" />
          </div>
          <div className="field">
            <label>Default qty</label>
            <input type="number" min="1" value={form.default_qty} onChange={(e) => set('default_qty', e.target.value)} />
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="btn-row">
          <button className="btn btn-primary" disabled={saving} onClick={save}>
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add item'}
          </button>
          {editingId && (
            <button className="btn btn-ghost" onClick={() => { setEditingId(null); setForm(EMPTY) }}>Cancel</button>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Catalog ({items.length})</h2>
        {items.length === 0 ? (
          <div className="empty-hint">
            Empty so far. It fills itself: when you approve a new item with “add to catalog” checked, it lands here.
          </div>
        ) : (
          <div className="list">
            {items.map((i) => (
              <div key={i.id} className="list-row">
                <div className="list-main">
                  <div>
                    {i.product_url
                      ? <a href={i.product_url} target="_blank" rel="noreferrer"><strong>{i.name}</strong></a>
                      : <strong>{i.name}</strong>}
                  </div>
                  <div className="muted small">
                    {vendorLabel(i.vendor)}{i.unit ? ` · ${i.unit}` : ''} · default ×{i.default_qty}
                  </div>
                </div>
                <div className="btn-row">
                  <button className="btn btn-ghost" onClick={() => startEdit(i)}>Edit</button>
                  <button className="btn btn-ghost" onClick={() => deactivate(i)}>Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
