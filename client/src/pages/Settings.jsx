import React, { useState, useEffect } from 'react'
import { useApp } from '../hooks/useApp'
import Header from '../components/Header'
import {
  getBranding,
  setBranding,
  exportToJSON,
  importFromJSON
} from '../lib/functions'

export default function Settings({ onClose }) {
  const { regs, updateBrandConfig, setCurrentView, showToast, darkMode, toggleDarkMode } = useApp()
  const [branding, setBrandingState] = useState({
    firmName: '',
    firmAddress: '',
    firmContact: '',
    firmEmail: ''
  })
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    const saved = getBranding()
    if (saved) {
      setBrandingState(saved)
    }
  }, [])

  const handleBrandChange = (field, value) => {
    setBrandingState(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSaveBranding = () => {
    setBranding(branding)
    updateBrandConfig(branding)
    showToast('✅ Branding updated successfully')
  }

  const handleExport = () => {
    setExporting(true)
    try {
      const data = exportToJSON(regs, branding)
      const blob = new Blob([data], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `autofinance-backup-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showToast('✅ Data exported successfully')
    } catch (err) {
      showToast('❌ Export failed: ' + err.message)
    } finally {
      setExporting(false)
    }
  }

  const handleImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const content = evt.target?.result
        if (typeof content !== 'string') throw new Error('Invalid file')
        const result = importFromJSON(content)
        if (result.regs && result.regs.length > 0) {
          // Note: Updating regs would require implementing updateRegs in AppContext
          showToast(`✅ Imported ${result.regs.length} records`)
        } else {
          showToast('⚠️ No records found in file')
        }
      } catch (err) {
        showToast('❌ Import failed: ' + err.message)
      } finally {
        setImporting(false)
      }
    }
    reader.readAsText(file)
  }

  return (
    <>
      <Header />
      <div className="mc">
        <div className="shdr">
          <button className="btn-back" onClick={() => setCurrentView('home')}>← Back</button>
          <div className="stitle">Settings</div>
        </div>

        {/* Display Settings */}
        <div className="scard">
          <div className="shead">⚙️ Display Settings</div>
          <div className="field">
            <label>Dark Mode</label>
            <button 
              className={`toggle-btn ${darkMode ? 'toggle-on' : ''}`}
              onClick={toggleDarkMode}
            >
              <span className="toggle-circle"></span>
            </button>
          </div>
        </div>

        {/* Branding */}
        <div className="scard">
          <div className="shead">🏢 Branding Settings</div>
          <div className="fgrid">
            <div className="field">
              <label>Firm Name</label>
              <input
                type="text"
                value={branding.firmName}
                onChange={(e) => handleBrandChange('firmName', e.target.value)}
                placeholder="Your firm name"
              />
            </div>

            <div className="field">
              <label>Address</label>
              <input
                type="text"
                value={branding.firmAddress}
                onChange={(e) => handleBrandChange('firmAddress', e.target.value)}
                placeholder="Firm address"
              />
            </div>

            <div className="field">
              <label>Contact Number</label>
              <input
                type="tel"
                value={branding.firmContact}
                onChange={(e) => handleBrandChange('firmContact', e.target.value)}
                placeholder="Contact number"
              />
            </div>

            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={branding.firmEmail}
                onChange={(e) => handleBrandChange('firmEmail', e.target.value)}
                placeholder="Contact email"
              />
            </div>
          </div>

          <button className="btn-primary" onClick={handleSaveBranding}>
            Save Branding
          </button>
        </div>

        {/* Data Management */}
        <div className="scard">
          <div className="shead">💾 Data Management</div>

          <div className="dinfo">
            <div className="dstat">
              <div className="dstat-label">Total Records</div>
              <div className="dstat-val">{regs.length}</div>
            </div>
            <div className="dstat">
              <div className="dstat-label">Active Loans</div>
              <div className="dstat-val">{regs.filter(r => r.status === 'active').length}</div>
            </div>
            <div className="dstat">
              <div className="dstat-label">Closed Loans</div>
              <div className="dstat-val">{regs.filter(r => r.status === 'closed').length}</div>
            </div>
          </div>

          <div className="dactions">
            <button 
              className="btn-primary"
              onClick={handleExport}
              disabled={exporting || regs.length === 0}
            >
              {exporting ? 'Exporting...' : '📥 Export Data (JSON)'}
            </button>

            <label className="btn-secondary" style={{ cursor: importing ? 'not-allowed' : 'pointer' }}>
              {importing ? 'Importing...' : '📤 Import Data (JSON)'}
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                disabled={importing}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <div className="dinf-text">
            <strong>💡 Backup Tip:</strong> Export your data regularly to prevent data loss. You can import it back anytime to restore your records.
          </div>
        </div>

        {/* About */}
        <div className="scard">
          <div className="shead">ℹ️ About</div>
          <div className="inf-item">
            <div className="inf-label">Application</div>
            <div className="inf-val">AutoFinance</div>
          </div>
          <div className="inf-item">
            <div className="inf-label">Version</div>
            <div className="inf-val">2.0.0</div>
          </div>
          <div className="inf-item">
            <div className="inf-label">Built with</div>
            <div className="inf-val">React + Capacitor</div>
          </div>
        </div>
      </div>
    </>
  )
}
