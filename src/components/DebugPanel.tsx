import React from 'react'
import { useAuth } from '@/contexts/AuthContext'

export default function DebugPanel() {
  const { user, profile, loading } = useAuth()
  const params = new URLSearchParams(window.location.search)
  if (!params.get('debug')) return null

  return (
    <div style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 9999, background: 'rgba(0,0,0,0.85)', color: '#fff', padding: 12, borderRadius: 8, fontSize: 12, maxWidth: 320 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Debug Panel</div>
      <div><strong>Loading:</strong> {String(loading)}</div>
      <div style={{ marginTop: 8 }}><strong>Session User:</strong><pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(user, null, 2)}</pre></div>
      <div style={{ marginTop: 8 }}><strong>Profile:</strong><pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(profile, null, 2)}</pre></div>
    </div>
  )
}
