import React, { useState } from 'react';
import { useApp } from '../hooks/useApp';
import { calcNPARisk, calcDaysLate } from '../utils/helpers';
import { getReminders, sendPaymentReminder } from '../utils/reminders';
import { buildWhatsAppMessage, sendWhatsAppMessage } from '../utils/whatsappIntegration';

export function Reminders() {
  const { regs, setCurrentView, setSelectedReg, currentRole } = useApp();
  const [filterType, setFilterType] = useState('all');
  const [whatsappModal, setWhatsappModal] = useState(null); // { reg, lastEMI }
  const [whatsappLanguage, setWhatsappLanguage] = useState('en');
  const [whatsappTemplate, setWhatsappTemplate] = useState('urgent');

  // Generate reminders from loans
  const reminders = regs
    .filter(r => r.status === 'active')
    .map(reg => {
      const risk = calcNPARisk(reg);
      const lastEMI = reg.emiSchedule?.[reg.emiSchedule.length - 1];

      return {
        reg,
        risk,
        lastEMI,
        type: risk.risk === 'pending' ? 'pending' : risk.daysLate > 90 ? 'severe' : risk.daysLate > 60 ? 'serious' : risk.daysLate > 30 ? 'warning' : 'safe',
        daysLate: risk.daysLate,
      };
    })
    .sort((a, b) => b.daysLate - a.daysLate);

  const filtered = filterType === 'all' ? reminders : reminders.filter(r => r.type === filterType);

  const getReminderText = (reminder) => {
    if (reminder.type === 'pending') {
      return 'Payment pending for this EMI';
    }
    if (reminder.daysLate > 90) {
      return `⚠️ SEVERE: Payment is ${reminder.daysLate} days overdue!`;
    }
    if (reminder.daysLate > 60) {
      return `🔴 No action: Payment is ${reminder.daysLate} days overdue`;
    }
    if (reminder.daysLate > 30) {
      return `⚠️ Warning: Payment is ${reminder.daysLate} days late`;
    }
    return 'Payment received on time';
  };

  const getBadgeStyle = (type) => {
    const styles = {
      pending: { background: '#dbeafe', color: '#1d4ed8' },
      safe: { background: '#dcfce7', color: '#15803d' },
      warning: { background: '#fef3c7', color: '#92400e' },
      serious: { background: '#fee2e2', color: '#991b1b' },
      severe: { background: '#fee2e2', color: '#991b1b' },
    };
    return styles[type] || styles.safe;
  };

  const handleOpenRemission = (reg) => {
    setSelectedReg(reg);
    setCurrentView('detail');
  };

  const handleSendWhatsApp = (reg, lastEMI) => {
    if (!reg.custPhone) {
      alert('No phone number on file for this customer');
      return;
    }
    setWhatsappModal({ reg, lastEMI });
  };

  const handleWhatsAppSend = () => {
    if (!whatsappModal) return;
    const { reg, lastEMI } = whatsappModal;
    const msg = buildWhatsAppMessage(reg, lastEMI, whatsappLanguage, whatsappTemplate);
    sendWhatsAppMessage(reg.custPhone, msg);
    setWhatsappModal(null);
    alert('Payment reminder sent via WhatsApp!');
  };

  return (
    <div className="mc">
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '28px', flexWrap: 'wrap' }}>
        <h2 className="stitle">Payment Reminders</h2>
        <button className="btn-back" onClick={() => setCurrentView('home')} style={{ marginLeft: 'auto' }}>
          ← Home
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="rem-nav">
        <button
          className={`rem-tab ${filterType === 'all' ? 'active' : ''}`}
          onClick={() => setFilterType('all')}
        >
          All Loans {reminders.length > 0 && <span className="rem-badge">{reminders.length}</span>}
        </button>
        <button
          className={`rem-tab ${filterType === 'severe' ? 'active' : ''}`}
          onClick={() => setFilterType('severe')}
        >
          Severe {reminders.filter(r => r.type === 'severe').length > 0 && <span className="rem-badge">{reminders.filter(r => r.type === 'severe').length}</span>}
        </button>
        <button
          className={`rem-tab ${filterType === 'serious' ? 'active' : ''}`}
          onClick={() => setFilterType('serious')}
        >
          Serious {reminders.filter(r => r.type === 'serious').length > 0 && <span className="rem-badge">{reminders.filter(r => r.type === 'serious').length}</span>}
        </button>
        <button
          className={`rem-tab ${filterType === 'warning' ? 'active' : ''}`}
          onClick={() => setFilterType('warning')}
        >
          Warning {reminders.filter(r => r.type === 'warning').length > 0 && <span className="rem-badge">{reminders.filter(r => r.type === 'warning').length}</span>}
        </button>
        <button
          className={`rem-tab ${filterType === 'pending' ? 'active' : ''}`}
          onClick={() => setFilterType('pending')}
        >
          Pending {reminders.filter(r => r.type === 'pending').length > 0 && <span className="rem-badge">{reminders.filter(r => r.type === 'pending').length}</span>}
        </button>
      </div>

      {/* Reminder Cards */}
      <div style={{ marginTop: '24px' }}>
        {filtered.length === 0 ? (
          <div className="nores">No reminders in this category</div>
        ) : (
          filtered.map((reminder) => (
            <div key={reminder.reg.regNo} className={`rem-card reminder-card-${reminder.type}`}>
              <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => handleOpenRemission(reminder.reg)}>
                <div className="rem-title">{reminder.reg.regNo}</div>
                <div className="rem-sub">{reminder.reg.custName}</div>
                <div style={{ marginTop: '8px' }}>{getReminderText(reminder)}</div>
              </div>
              <div style={{ textAlign: 'right', whiteSpace: 'nowrap', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--accent)' }}>
                  ₹{reminder.reg.emiAmount?.toLocaleString('en-IN') || '0'}
                </div>
                <span
                  className="rem-chip"
                  style={{
                    ...getBadgeStyle(reminder.type),
                    padding: '5px 12px',
                    borderRadius: '20px',
                    fontSize: '11px',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                  }}
                >
                  {reminder.type}
                </span>
                {reminder.reg.custPhone && currentRole !== 'view' && (
                  <button
                    className="tbtn"
                    onClick={() => handleSendWhatsApp(reminder.reg, reminder.lastEMI)}
                    style={{
                      fontSize: '12px',
                      padding: '5px 10px',
                      background: '#25d366',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    💬 Send Reminder
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* WhatsApp Modal */}
      {whatsappModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '400px',
            width: '90%',
            maxHeight: '80vh',
            overflowY: 'auto',
          }}>
            <h3>Send Payment Reminder</h3>
            <p style={{ color: '#666', fontSize: '14px', marginBottom: '16px' }}>
              To: {whatsappModal.reg.custName} ({whatsappModal.reg.custPhone})
            </p>
            
            <div style={{ marginBottom: '16px' }}>
              <label>Language:</label>
              <select
                value={whatsappLanguage}
                onChange={(e) => setWhatsappLanguage(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd', marginTop: '4px' }}
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिंदी)</option>
                <option value="te">Telugu (తెలుగు)</option>
              </select>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label>Template:</label>
              <select
                value={whatsappTemplate}
                onChange={(e) => setWhatsappTemplate(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd', marginTop: '4px' }}
              >
                <option value="friendly">Friendly</option>
                <option value="formal">Formal</option>
                <option value="urgent">Urgent</option>
                <option value="short">Short</option>
              </select>
            </div>

            <div style={{
              background: '#f5f7fa',
              padding: '12px',
              borderRadius: '6px',
              marginBottom: '16px',
              fontSize: '13px',
            }}>
              {buildWhatsAppMessage(whatsappModal.reg, whatsappModal.lastEMI, whatsappLanguage, whatsappTemplate)}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="btn-save"
                onClick={handleWhatsAppSend}
                style={{ flex: 1, background: '#25d366' }}
              >
                Send via WhatsApp
              </button>
              <button className="btn-back" onClick={() => setWhatsappModal(null)} style={{ flex: 1 }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
