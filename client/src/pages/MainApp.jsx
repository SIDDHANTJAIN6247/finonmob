import React, { useEffect } from 'react'
import { useApp } from '../hooks/useApp'
import Login from './Login'
import Home from './Home'
import LoanList from './LoanList'
import LoanDetail from './LoanDetail'
import NewLoan from './NewLoan'
import Reminders from './Reminders'
import Settings from './Settings'
import '../styles/app.css'

export default function MainApp() {
  const {
    isLoggedIn,
    currentView,
    toastMessage,
    darkMode,
    showSettingsModal,
    setShowSettingsModal
  } = useApp()

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark-mode')
    } else {
      document.documentElement.classList.remove('dark-mode')
    }
  }, [darkMode])

  if (!isLoggedIn) {
    return <Login />
  }

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast" style={{ display: 'block' }}>
          {toastMessage}
        </div>
      )}

      {/* Main Content */}
      {currentView === 'home' && <Home />}
      {currentView === 'loans' && <LoanList />}
      {currentView === 'detail' && <LoanDetail />}
      {currentView === 'new' && <NewLoan />}
      {currentView === 'reminders' && <Reminders />}

      {/* Settings Modal Overlay */}
      {showSettingsModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          zIndex: 999,
          animation: 'fadeIn 150ms',
          backdropFilter: 'blur(4px)'
        }} onClick={() => setShowSettingsModal(false)} />
      )}

      {/* Settings Side Panel */}
      {showSettingsModal && (
        <div style={{
          position: 'fixed',
          right: 0,
          top: 0,
          bottom: 0,
          width: 'min(90vw, 500px)',
          background: 'var(--bg, white)',
          zIndex: 1000,
          boxShadow: '-2px 0 10px rgba(0, 0, 0, 0.2)',
          animation: 'slideInRight 250ms',
          overflowY: 'auto'
        }}>
          <button
            onClick={() => setShowSettingsModal(false)}
            style={{
              position: 'sticky',
              top: '16px',
              right: '16px',
              float: 'right',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              border: 'none',
              background: 'var(--light, #f5f5f5)',
              cursor: 'pointer',
              fontSize: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10
            }}
          >
            ✕
          </button>
          <div style={{ padding: '16px' }}>
            <Settings onClose={() => setShowSettingsModal(false)} />
          </div>
        </div>
      )}
    </>
  )
}
