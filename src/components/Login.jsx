import React from 'react'
import { supabase } from '../supabase.js'

export default function Login() {
  const signIn = () =>
    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })

  return (
    <div className="page-center">
      <div className="login-card">
        <div className="login-logo">🚀</div>
        <h1>Moonshot Supplies</h1>
        <p>Out of something? Say it here, not in Slack.</p>
        <button className="btn btn-primary btn-lg" onClick={signIn}>
          Sign in with Google
        </button>
        <p className="login-hint">Use your Moonshot Google account.</p>
      </div>
    </div>
  )
}
