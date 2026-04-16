import React from 'react'
import { useApp } from '../hooks/useApp'
import { getBranding } from '../lib/functions'

export default function Header() {
  const { currentRole, toggleDarkMode, darkMode, setIsLoggedIn, setCurrentView, brandConfig } = useApp()

  const branding = brandConfig || getBranding()

  return (
    <div className="app-hdr">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ fontSize: '24px' }}>🚗</div>
        <div>
          <h1 style={{ margin: 0, fontSize: '18px' }}>{branding.firmName || 'AutoFinance'}</h1>
          <small style={{ margin: 0, fontSize: '11px', opacity: 0.7 }}>Management System</small>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <span
          style={{
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '11px',
            fontWeight: '700',
            background: currentRole === 'admin' ? '#dbeafe' : currentRole === 'operator' ? '#dcfce7' : '#f1f5f9',
            color: currentRole === 'admin' ? '#1d4ed8' : currentRole === 'operator' ? '#15803d' : '#64748b'
          }}
        >
          {currentRole.toUpperCase()}
        </span>

        <button
          className="hdr-out"
          onClick={toggleDarkMode}
          title={darkMode ? 'Light mode' : 'Dark mode'}
          style={{
            background: 'rgba(96, 165, 250, 0.15)',
            border: '1px solid rgba(96, 165, 250, 0.3)',
            color: '#60a5fa',
            padding: '9px 14px',
            borderRadius: '10px',
            fontFamily: "'DM Sans', sans-serif",
            fontSize: '16px',
            cursor: 'pointer',
            minWidth: '42px',
            minHeight: '42px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>

        <button
          className="hdr-out"
          onClick={() => {
            setIsLoggedIn(false)
          }}
          title="Logout"
          style={{
            background: 'rgba(96, 165, 250, 0.15)',
            border: '1px solid rgba(96, 165, 250, 0.3)',
            color: '#60a5fa',
            padding: '9px 14px',
            borderRadius: '10px',
            fontFamily: "'DM Sans', sans-serif",
            fontSize: '16px',
            cursor: 'pointer',
            minWidth: '42px',
            minHeight: '42px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          🚪
        </button>
      </div>
    </div>
  )
}
