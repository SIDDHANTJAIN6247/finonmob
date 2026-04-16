import React, { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp';
import {
  saveCustomFormulas,
  getCustomFormulas,
  saveReminderSettings,
  getReminderSettings,
  isBiometricAvailable,
  isBiometricEnabled,
  setBiometricEnabled,
  getBackupUrl,
  setBackupUrl,
} from '../utils/helpers';
import { getStorageStats, clearLocalStorageItem, clearAllLocalStorage, exportAllData, formatBytes } from '../utils/storage';

export function Settings({ onClose }) {
  const { brandConfig, setBrandConfig, darkMode, toggleDarkMode, setIsLoggedIn, setCurrentView, showToast, regs } = useApp();
  const [activeSection, setActiveSection] = useState(null); // null for menu, or specific section name
  const [storageStats, setStorageStats] = useState(null);

  // General
  const [firmName, setFirmName] = useState(brandConfig?.firmName || '');
  const [firmAddress, setFirmAddress] = useState(brandConfig?.firmAddress || '');
  const [adminContact, setAdminContact] = useState(brandConfig?.adminContact || '');

  // Formulas
  const [emiFormula, setEmiFormula] = useState('');
  const [lateFormula, setLateFormula] = useState('');
  const [refiFormula, setRefiFormula] = useState('');

  // Reminders
  const [daysBeforeDue, setDaysBeforeDue] = useState(3);
  const [enablePush, setEnablePush] = useState(true);
  const [enableSMS, setEnableSMS] = useState(false);
  const [enableEmail, setEnableEmail] = useState(false);

  // Cloud
  const [backupUrl, setBackupUrlLocal] = useState('');
  const [biometricEnabled, setBiometricEnabledLocal] = useState(false);

  useEffect(() => {
    const formulas = getCustomFormulas();
    setEmiFormula(formulas.emiFormula || '');
    setLateFormula(formulas.lateFormula || '');
    setRefiFormula(formulas.refiFormula || '');

    const reminders = getReminderSettings();
    setDaysBeforeDue(reminders.daysBeforeDue || 3);
    setEnablePush(reminders.enablePush !== false);
    setEnableSMS(reminders.enableSMS === true);
    setEnableEmail(reminders.enableEmail === true);

    setBackupUrlLocal(getBackupUrl());
    setBiometricEnabledLocal(isBiometricEnabled());

    // Load storage stats
    setStorageStats(getStorageStats());
  }, []);

  const handleSaveGeneral = () => {
    const updated = {
      ...(brandConfig || {}),
      firmName,
      firmAddress,
      adminContact,
    };
    setBrandConfig(updated);
    localStorage.setItem('af_brand_v1', JSON.stringify(updated));
    showToast('✅ Settings saved successfully!');
  };

  const handleSaveFormulas = () => {
    saveCustomFormulas(emiFormula, lateFormula, refiFormula);
    showToast('✅ Formulas saved successfully!');
  };

  const handleSaveReminders = () => {
    const settings = { daysBeforeDue, enablePush, enableSMS, enableEmail };
    saveReminderSettings(settings);
    showToast('✅ Reminder settings saved!');
  };

  const handleSaveBackupUrl = () => {
    setBackupUrl(backupUrl);
    showToast('✅ Cloud sync URL saved!');
  };

  const handleToggleBiometric = () => {
    if (!isBiometricAvailable()) {
      showToast('❌ Biometric not available on this device');
      return;
    }
    setBiometricEnabled(!biometricEnabled);
    setBiometricEnabledLocal(!biometricEnabled);
    showToast(biometricEnabled ? '❌ Biometric disabled' : '✅ Biometric enabled');
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      setIsLoggedIn(false);
      setCurrentView('home');
      showToast('Logged out successfully');
    }
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(regs, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `autofinance-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    showToast('📥 Data exported successfully!');
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const imported = JSON.parse(evt.target.result);
          if (Array.isArray(imported)) {
            localStorage.setItem('af_regs_v3', JSON.stringify(imported));
            window.location.reload();
          } else {
            alert('Invalid backup file format');
          }
        } catch (err) {
          alert('Error reading file: ' + err);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleClearStorageItem = (key) => {
    if (window.confirm(`Clear ${key}?`)) {
      clearLocalStorageItem(key);
      setStorageStats(getStorageStats());
      showToast(`✅ Cleared ${key}`);
    }
  };

  const handleClearAllStorage = () => {
    if (window.confirm('⚠️ This will clear ALL browser data. Are you sure?')) {
      clearAllLocalStorage();
      setStorageStats(getStorageStats());
      showToast('✅ All browser storage cleared');
      setTimeout(() => window.location.reload(), 1500);
    }
  };

  const handleExportAllStorage = () => {
    try {
      const data = exportAllData();
      const dataStr = JSON.stringify(data, null, 2);
      const link = document.createElement('a');
      link.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(dataStr);
      link.download = `autofinance-storage-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      showToast('📥 Storage data exported!');
    } catch (e) {
      showToast('❌ Export failed');
    }
  };

  return (
    <div>
      {/* MENU VIEW */}
      {activeSection === null && (
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '24px' }}>⚙️ Settings</h2>
          
          <div style={{ display: 'grid', gap: '12px' }}>
            <button 
              onClick={() => setActiveSection('general')}
              style={{
                padding: '16px',
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = 'var(--accent)'}
              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
            >
              <span>🏢 General Settings</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>

            <button 
              onClick={() => setActiveSection('formulas')}
              style={{
                padding: '16px',
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = 'var(--accent)'}
              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
            >
              <span>📐 Custom Formulas</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>

            <button 
              onClick={() => setActiveSection('reminders')}
              style={{
                padding: '16px',
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = 'var(--accent)'}
              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
            >
              <span>🔔 Payment Reminders</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>

            <button 
              onClick={() => setActiveSection('biometric')}
              style={{
                padding: '16px',
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = 'var(--accent)'}
              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
            >
              <span>🔐 Biometric</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>

            <button 
              onClick={() => setActiveSection('cloud')}
              style={{
                padding: '16px',
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = 'var(--accent)'}
              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
            >
              <span>☁️ Cloud Sync</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>

            <button 
              onClick={() => setActiveSection('data')}
              style={{
                padding: '16px',
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = 'var(--accent)'}
              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
            >
              <span>💾 Data Management</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>

            <button 
              onClick={() => setActiveSection('storage')}
              style={{
                padding: '16px',
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = 'var(--accent)'}
              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
            >
              <span>💾 Browser Storage</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>

            <button 
              onClick={() => handleLogout()}
              style={{
                padding: '16px',
                background: '#fee2e2',
                border: '1.5px solid #fca5a5',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                color: '#991b1b',
                transition: 'all 150ms',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onMouseOver={(e) => e.target.style.borderColor = '#dc2626'}
              onMouseOut={(e) => e.target.style.borderColor = '#fca5a5'}
            >
              <span>🚪 Logout</span>
              <span style={{ fontSize: '18px' }}>→</span>
            </button>
          </div>
        </div>
      )}

      {/* GENERAL SETTINGS */}
      {activeSection === 'general' && (
        <div className="fcard">
          <button 
            onClick={() => setActiveSection(null)}
            className="btn-back"
            style={{ marginBottom: '16px' }}
          >
            ← Back
          </button>
          <div className="fsec">🏢 General Settings</div>
          <div className="fsec" style={{ fontSize: '14px', fontWeight: '400', marginTop: '16px', marginBottom: '16px' }}>Brand & Company</div>
          <div className="fgrid">
            <div className="field">
              <label>Firm Name</label>
              <input
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                placeholder="Your company name"
              />
            </div>
            <div className="field">
              <label>Address</label>
              <input
                value={firmAddress}
                onChange={(e) => setFirmAddress(e.target.value)}
                placeholder="Company address"
              />
            </div>
            <div className="field">
              <label>Admin Contact</label>
              <input
                value={adminContact}
                onChange={(e) => setAdminContact(e.target.value)}
                placeholder="Contact number"
              />
            </div>
          </div>
          <div className="factions">
            <button className="btn-primary" onClick={handleSaveGeneral}>
              💾 Save Settings
            </button>
          </div>

          <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
              <div>
                <div style={{ fontWeight: '600' }}>🌙 Dark Mode</div>
                <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '4px' }}>
                  Toggle dark theme
                </div>
              </div>
              <label className="tgl" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={darkMode}
                  onChange={toggleDarkMode}
                />
                <span className="tgl-sl"></span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* FORMULAS */}
      {activeSection === 'formulas' && (
        <div className="fcard">
          <button 
            onClick={() => setActiveSection(null)}
            className="btn-back"
            style={{ marginBottom: '16px' }}
          >
            ← Back
          </button>
          <div className="fsec">📐 Custom Formulas</div>
          <div style={{ background: '#dcfce7', border: '1.5px solid #86efac', borderRadius: '12px', padding: '12px 14px', marginBottom: '16px', fontSize: '12px', color: '#15803d', fontWeight: '600' }}>
            ✅ These formulas are used for calculations. Use: P (Principal), R (Rate), T (Tenure)
          </div>

          <div className="field">
            <label>EMI Formula</label>
            <input
              type="text"
              placeholder="e.g. (P * R * T / 100 + P) / T"
              value={emiFormula}
              onChange={(e) => setEmiFormula(e.target.value)}
            />
            <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>
              Default: ((P × R% × T) + P) / T
            </div>
          </div>

          <div className="field">
            <label>Late Charge Formula</label>
            <input
              type="text"
              placeholder="e.g. Amount * R / 100 / 30 * Days"
              value={lateFormula}
              onChange={(e) => setLateFormula(e.target.value)}
            />
            <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>
              Use: Amount, R (Rate%), Days
            </div>
          </div>

          <div className="field">
            <label>Refinance Formula</label>
            <input
              type="text"
              placeholder="e.g. P + (P * 0.02 * M) - Paid"
              value={refiFormula}
              onChange={(e) => setRefiFormula(e.target.value)}
            />
            <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>
              Use: P (Principal), M (Months), Paid (Total EMI Paid)
            </div>
          </div>

          <div className="factions">
            <button className="btn-primary" onClick={handleSaveFormulas}>
              💾 Save Formulas
            </button>
          </div>
        </div>
      )}

      {/* REMINDERS */}
      {activeSection === 'reminders' && (
        <div className="fcard">
          <button 
            onClick={() => setActiveSection(null)}
            className="btn-back"
            style={{ marginBottom: '16px' }}
          >
            ← Back
          </button>
          <div className="fsec">🔔 Payment Reminders</div>
          <div style={{ background: '#dbeafe', border: '1.5px solid #93c5fd', borderRadius: '12px', padding: '12px 14px', marginBottom: '16px', fontSize: '12px', color: '#1e40af', fontWeight: '600' }}>
            Configure when and how you want to receive payment reminders
          </div>

          <div className="fgrid">
            <div className="field">
              <label>Days Before Due</label>
              <input
                type="number"
                min="0"
                max="30"
                value={daysBeforeDue}
                onChange={(e) => setDaysBeforeDue(parseInt(e.target.value))}
              />
              <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>
                Remind {daysBeforeDue} day(s) before due date
              </div>
            </div>
          </div>

          <div style={{ marginTop: '16px' }}>
            <div style={{ fontWeight: '600', marginBottom: '12px' }}>Notification Methods</div>
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <span>🔔 Push Notifications</span>
              <label className="tgl" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={enablePush}
                  onChange={(e) => setEnablePush(e.target.checked)}
                />
                <span className="tgl-sl"></span>
              </label>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <span>📱 SMS Notifications</span>
              <label className="tgl" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={enableSMS}
                  onChange={(e) => setEnableSMS(e.target.checked)}
                />
                <span className="tgl-sl"></span>
              </label>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
              <span>📧 Email Notifications</span>
              <label className="tgl" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={enableEmail}
                  onChange={(e) => setEnableEmail(e.target.checked)}
                />
                <span className="tgl-sl"></span>
              </label>
            </div>
          </div>

          <div className="factions" style={{ marginTop: '20px' }}>
            <button className="btn-primary" onClick={handleSaveReminders}>
              💾 Save Reminder Settings
            </button>
          </div>
        </div>
      )}

      {/* BIOMETRIC */}
      {activeSection === 'biometric' && (
        <div className="fcard">
          <button 
            onClick={() => setActiveSection(null)}
            className="btn-back"
            style={{ marginBottom: '16px' }}
          >
            ← Back
          </button>
          <div className="fsec">🔐 Biometric Authentication</div>
          <div style={{ background: isBiometricAvailable() ? '#dbeafe' : '#fee2e2', border: `1.5px solid ${isBiometricAvailable() ? '#93c5fd' : '#fca5a5'}`, borderRadius: '12px', padding: '12px 14px', marginBottom: '16px', fontSize: '12px', color: isBiometricAvailable() ? '#1e40af' : '#991b1b', fontWeight: '600' }}>
            {isBiometricAvailable() ? '✅ Biometric available on this device' : '❌ Biometric not available on this device'}
          </div>

          {isBiometricAvailable() && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0' }}>
              <div>
                <div style={{ fontWeight: '600' }}>🖐️ Fingerprint/Face Recognition</div>
                <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '4px' }}>
                  Use biometric for faster login
                </div>
              </div>
              <label className="tgl" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={biometricEnabled}
                  onChange={handleToggleBiometric}
                />
                <span className="tgl-sl"></span>
              </label>
            </div>
          )}
        </div>
      )}

      {/* CLOUD SYNC */}
      {activeSection === 'cloud' && (
        <div className="fcard">
          <button 
            onClick={() => setActiveSection(null)}
            className="btn-back"
            style={{ marginBottom: '16px' }}
          >
            ← Back
          </button>
          <div className="fsec">☁️ Google Sheets Integration</div>
          <div style={{ background: '#dbeafe', border: '1.5px solid #93c5fd', borderRadius: '12px', padding: '12px 14px', marginBottom: '16px', fontSize: '12px', color: '#1e40af', fontWeight: '600' }}>
            Sync your data to Google Sheets for automatic backup and cloud access
          </div>

          <div className="field">
            <label>Google Apps Script URL</label>
            <input
              type="text"
              placeholder="https://script.google.com/macros/d/..."
              value={backupUrl}
              onChange={(e) => setBackupUrlLocal(e.target.value)}
            />
          </div>

          <div className="factions">
            <button className="btn-primary" onClick={handleSaveBackupUrl}>
              💾 Save & Test Connection
            </button>
          </div>

          <div style={{ marginTop: '16px', padding: '12px', background: 'var(--light)', borderRadius: '8px', fontSize: '12px', color: 'var(--gray)' }}>
            <strong>Setup Instructions:</strong><br />
            1. Create Google Sheet<br />
            2. Go to script.google.com and paste the provided code<br />
            3. Deploy as Web App<br />
            4. Copy the deployment URL above
          </div>
        </div>
      )}

      {/* DATA MANAGEMENT */}
      {activeSection === 'data' && (
        <div className="fcard">
          <button 
            onClick={() => setActiveSection(null)}
            className="btn-back"
            style={{ marginBottom: '16px' }}
          >
            ← Back
          </button>
          <div className="fsec">💾 Data Management</div>

          <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <button className="btn-sub" onClick={handleExportData}>
              📥 Export Backup
            </button>
            <button className="btn-sub" onClick={handleImportData}>
              📤 Import Backup
            </button>
          </div>

          <div style={{ padding: '16px', background: 'var(--light)', borderRadius: '8px', marginTop: '16px', fontSize: '13px', color: 'var(--gray)' }}>
            <strong>💾 Backup Information:</strong><br />
            Current records: {regs.length} loan(s)<br />
            Last export: Check your downloads folder
          </div>
        </div>
      )}

      {/* BROWSER STORAGE */}
      {activeSection === 'storage' && (
        <div className="fcard">
          <button 
            onClick={() => setActiveSection(null)}
            className="btn-back"
            style={{ marginBottom: '16px' }}
          >
            ← Back
          </button>
          <div className="fsec">💾 Browser Storage Management</div>

          {storageStats && (
            <div style={{ marginTop: '16px' }}>
              {/* Storage Overview */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                marginBottom: '20px'
              }}>
                <div style={{
                  background: '#eff6ff',
                  border: '1.5px solid #0ea5e9',
                  borderRadius: '10px',
                  padding: '14px'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--gray)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    LocalStorage
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: '#0369a1' }}>
                    {formatBytes(storageStats.localStorage.totalSize)}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>
                    {storageStats.localStorage.totalItems} item(s) stored
                  </div>
                </div>

                <div style={{
                  background: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: '10px',
                  padding: '14px'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--gray)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    SessionStorage
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: '#15803d' }}>
                    {formatBytes(storageStats.sessionStorage.totalSize)}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>
                    {storageStats.sessionStorage.totalItems} item(s) stored
                  </div>
                </div>
              </div>

              {/* LocalStorage Items */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--navy)', marginBottom: '10px', textTransform: 'uppercase' }}>
                  📦 LocalStorage Items
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {storageStats.localStorage.items.length > 0 ? (
                    storageStats.localStorage.items.map((item) => (
                      <div
                        key={item.key}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          background: '#f9fafb',
                          border: '1px solid var(--border)',
                          borderRadius: '6px',
                          fontSize: '12px'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: '600', color: 'var(--navy)' }}>{item.key}</div>
                          <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '2px' }}>
                            {formatBytes(item.size)}
                          </div>
                        </div>
                        <button
                          onClick={() => handleClearStorageItem(item.key)}
                          style={{
                            padding: '6px 10px',
                            background: '#fee2e2',
                            border: '1px solid #fca5a5',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '11px',
                            fontWeight: '600',
                            color: '#991b1b',
                            transition: 'all 150ms'
                          }}
                          onMouseOver={(e) => e.target.style.background = '#fecaca'}
                          onMouseOut={(e) => e.target.style.background = '#fee2e2'}
                        >
                          🗑️ Clear
                        </button>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: 'var(--gray)', fontSize: '12px' }}>No items stored</div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div style={{ 
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                marginTop: '20px',
                paddingTop: '20px',
                borderTop: '1px solid var(--border)'
              }}>
                <button
                  onClick={handleExportAllStorage}
                  style={{
                    padding: '10px 14px',
                    background: '#dbeafe',
                    border: '1.5px solid #0ea5e9',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#0369a1',
                    transition: 'all 150ms'
                  }}
                  onMouseOver={(e) => e.target.background = '#bfdbfe'}
                  onMouseOut={(e) => e.target.background = '#dbeafe'}
                >
                  📥 Export Storage
                </button>

                <button
                  onClick={handleClearAllStorage}
                  style={{
                    padding: '10px 14px',
                    background: '#fee2e2',
                    border: '1.5px solid #fca5a5',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#991b1b',
                    transition: 'all 150ms'
                  }}
                  onMouseOver={(e) => e.target.background = '#fecaca'}
                  onMouseOut={(e) => e.target.background = '#fee2e2'}
                >
                  🗑️ Clear All
                </button>
              </div>

              <div style={{ 
                marginTop: '16px',
                padding: '12px 14px',
                background: '#fef9c3',
                border: '1.5px solid #fde047',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#b91c1c'
              }}>
                ⚠️ Clearing storage will delete all app data. Make sure to backup first!
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
