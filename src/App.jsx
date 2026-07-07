import React, { useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase.js'
import Login from './components/Login.jsx'
import RequestForm from './components/RequestForm.jsx'
import RequestList from './components/RequestList.jsx'
import Approvals from './components/Approvals.jsx'
import OrderPrep from './components/OrderPrep.jsx'
import Catalog from './components/Catalog.jsx'

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = loading
  const [profile, setProfile] = useState(null)
  const [locations, setLocations] = useState([])
  const [items, setItems] = useState([])
  const [tab, setTab] = useState('request')
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const loadCore = useCallback(async () => {
    if (!session) return
    const [{ data: prof }, { data: locs }, { data: its }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', session.user.id).single(),
      supabase.from('locations').select('*').order('id'),
      supabase.from('items').select('*').eq('active', true).order('name')
    ])
    setProfile(prof)
    setLocations(locs || [])
    setItems(its || [])
  }, [session])

  useEffect(() => { loadCore() }, [loadCore])

  const refreshItems = useCallback(async () => {
    const { data } = await supabase.from('items').select('*').eq('active', true).order('name')
    setItems(data || [])
  }, [])

  const refreshPendingCount = useCallback(async () => {
    const { count } = await supabase
      .from('requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')
    setPendingCount(count || 0)
  }, [])

  useEffect(() => { if (profile?.role === 'manager') refreshPendingCount() }, [profile, tab, refreshPendingCount])

  if (session === undefined) return <div className="page-center"><div className="spinner" /></div>
  if (!session) return <Login />

  const isManager = profile?.role === 'manager'

  const tabs = [
    { id: 'request', label: 'Request something' },
    { id: 'list', label: 'Requests' },
    ...(isManager
      ? [
          { id: 'approvals', label: pendingCount ? `Approvals (${pendingCount})` : 'Approvals' },
          { id: 'orders', label: 'Order prep' },
          { id: 'catalog', label: 'Catalog' }
        ]
      : [])
  ]

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="brand-mark">🚀</span>
          <span className="brand-name">Moonshot Supplies</span>
        </div>
        <div className="user">
          <span className="user-name">{profile?.full_name || session.user.email}{isManager ? ' · Manager' : ''}</span>
          <button className="btn btn-ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </header>

      <nav className="tabs">
        {tabs.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>

      <main className="main">
        {tab === 'request' && (
          <RequestForm
            profile={profile}
            locations={locations}
            items={items}
            onSubmitted={() => { setTab('list'); refreshPendingCount() }}
          />
        )}
        {tab === 'list' && <RequestList profile={profile} locations={locations} />}
        {tab === 'approvals' && isManager && (
          <Approvals profile={profile} locations={locations} onChange={() => { refreshPendingCount(); refreshItems() }} />
        )}
        {tab === 'orders' && isManager && <OrderPrep locations={locations} />}
        {tab === 'catalog' && isManager && <Catalog profile={profile} items={items} onChange={refreshItems} />}
      </main>
    </div>
  )
}
