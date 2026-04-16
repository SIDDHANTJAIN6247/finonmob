import React from 'react';
import { useApp } from '../hooks/useApp';

export function Header({ onSettingsClick }) {
  const { currentRole, darkMode, toggleDarkMode, setCurrentView, setIsLoggedIn, brandConfig } = useApp();

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      setIsLoggedIn(false);
      setCurrentView('home');
    }
  };

  const handleSettings = () => {
    if (onSettingsClick) {
      onSettingsClick();
    } else {
      setCurrentView('settings');
    }
  };

  const handlePullFromCloud = () => {
    alert('Cloud sync feature - Connect to Google Sheets');
  };

  return (
    <div className="app-hdr">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div id="hdr-logo-wrap">
          {brandConfig?.logoData && (
            <img src={brandConfig.logoData} alt="Logo" style={{ height: '48px', borderRadius: '8px' }} />
          )}
        </div>
        <div>
          <h1 id="hdr-firm-name">{brandConfig?.firmName || 'AutoFinance'}</h1>
          <small id="hdr-firm-sub">Management System</small>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <span className={`role-badge role-${currentRole}`}>{currentRole.charAt(0).toUpperCase() + currentRole.slice(1)}</span>
        <button className="hdr-out" onClick={handlePullFromCloud} title="Pull latest data from Google Sheets">
          ☁️
        </button>
        <button className="hdr-out" onClick={() => setCurrentView('tutorial')} title="Get Apps Script code and setup tutorial">
          📚
        </button>
        <button className="hdr-out" onClick={handleSettings} title="Settings">
          ⚙️
        </button>
        <button className="hdr-out" onClick={toggleDarkMode} title={darkMode ? 'Light Mode' : 'Dark Mode'}>
          {darkMode ? '☀️' : '🌙'}
        </button>
        <button className="hdr-out" onClick={handleLogout} title="Logout">
          🚪
        </button>
      </div>
    </div>
  );
}
