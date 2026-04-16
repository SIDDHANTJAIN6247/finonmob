import React, { useEffect, useState } from 'react';
import { useApp } from './hooks/useApp';
import { useInactivity } from './hooks/useInactivity';
import { Header } from './components/Header';
import { Toast } from './components/Toast';
import { Loader } from './components/Loader';
import { Login } from './pages/Login';
import { Home } from './pages/Home';
import { LoanList } from './pages/LoanList';
import { LoanDetail } from './pages/LoanDetail';
import { ClosedLoans } from './pages/ClosedLoans';
import { NewLoan } from './pages/NewLoan';
import { Reminders } from './pages/Reminders';
import { Settings } from './pages/Settings';
import './styles.css';
import './styles/app.css';

function App() {
  try {
    const context = useApp();
    
    if (!context) {
      return (
        <div style={{ padding: '20px', color: 'red', fontFamily: 'Arial' }}>
          <h2>Error: Context not available</h2>
          <p>The app context is not initialized properly.</p>
        </div>
      );
    }

    const { isLoggedIn, currentView, setCurrentView, setIsLoggedIn, showSettingsModal, setShowSettingsModal } = context;
    const [isLoading, setIsLoading] = useState(false);

    // Setup inactivity timer
    useInactivity(isLoggedIn, () => {
      setIsLoggedIn(false);
    });

    if (!isLoggedIn) {
      return <Login />;
    }

    const renderView = () => {
      switch (currentView) {
        case 'home':
          return <Home />;
        case 'oldLoans':
          return <LoanList />;
        case 'closedLoans':
          return <ClosedLoans />;
        case 'loan':
          return <LoanDetail />;
        case 'new':
          return <NewLoan />;
        case 'reminders':
          return <Reminders />;
        case 'tutorial':
          return (
            <div className="mc">
              <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '16px' }}>Setup Tutorial</h2>
              <p>Integration with Google Sheets coming soon. For now, use the Import/Export features in Settings.</p>
              <button className="btn-sub" onClick={() => setShowSettingsModal(true)}>
                Go to Settings
              </button>
            </div>
          );
        default:
          return <Home />;
      }
    };

    return (
      <div>
        {/* Inactivity Bar */}
        <div id="inactivity-bar" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '3px',
          background: 'var(--accent)',
          zIndex: 10000,
        }} />
        
        <Header onSettingsClick={() => setShowSettingsModal(true)} />
        <div id="app-wrap" style={{ display: 'block' }}>
          {renderView()}
        </div>
        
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
            background: 'var(--bg)',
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
                background: 'var(--light)',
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
        
        <Toast />
        <Loader isVisible={isLoading} />
      </div>
    );
  } catch (err) {
    console.error('App Error:', err);
    return (
      <div style={{ padding: '20px', fontFamily: 'Arial', color: 'red', whiteSpace: 'pre-wrap' }}>
        <h2 style={{ color: 'darkred' }}>⚠️ App Error</h2>
        <p><strong>Error:</strong> {err?.message}</p>
        <p><strong>Stack:</strong></p>
        <pre style={{ background: '#f5f5f5', padding: '10px', overflow: 'auto', maxHeight: '300px' }}>
          {err?.stack}
        </pre>
      </div>
    );
  }
}

export default App;
