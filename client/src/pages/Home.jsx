import React, { useCallback } from 'react'
import { useApp } from '../hooks/useApp'
import Header from '../components/Header'

export default function Home() {
  const { regs, setCurrentView, currentRole, setSelectedReg, setShowSettingsModal } = useApp()

  const activeCount = regs.filter(r => r.status === 'active').length
  const closedCount = regs.filter(r => r.status === 'closed').length

  const handleNavigation = useCallback((view) => {
    if (view === 'settings') {
      setShowSettingsModal(true)
    } else {
      setCurrentView(view)
    }
  }, [setCurrentView, setShowSettingsModal])

  return (
    <>
      <Header />
      <div className="mc">
        <button 
          className="btn-back" 
          onClick={() => setCurrentView('home')}
          style={{ marginBottom: '16px', visibility: 'hidden', pointerEvents: 'none' }}
        >
          ← Back
        </button>
        <h1 className="greet">Good Day</h1>
        <p className="greet-sub">You have {activeCount} active loans</p>

        <div className="ogrid">
          <div
            className="ocard"
            onClick={() => handleNavigation('loans')}
            style={{ cursor: 'pointer' }}
          >
            <div className="ic">📋</div>
            <h2>Active Loans</h2>
            <p>{activeCount}</p>
          </div>

          <div
            className="ocard"
            onClick={() => handleNavigation('loans')}
            style={{ cursor: 'pointer' }}
          >
            <div className="ic">✅</div>
            <h2>Closed Loans</h2>
            <p>{closedCount}</p>
          </div>

          <div
            className="ocard"
            onClick={() => handleNavigation('new')}
            style={{ cursor: 'pointer' }}
          >
            <div className="ic">➕</div>
            <h2>New Registration</h2>
            <p>Add a new loan</p>
          </div>

          <div
            className="ocard"
            onClick={() => handleNavigation('reminders')}
            style={{ cursor: 'pointer' }}
          >
            <div className="ic">🔔</div>
            <h2>Payment Alerts</h2>
            <p>View overdue EMIs</p>
          </div>

          <div
            className="ocard"
            onClick={() => handleNavigation('settings')}
            style={{ cursor: 'pointer' }}
          >
            <div className="ic">⚙️</div>
            <h2>Settings</h2>
            <p>Branding & backup</p>
          </div>
        </div>
      </div>
    </>
  )
}
