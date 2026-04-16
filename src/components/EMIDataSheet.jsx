import React, { useState } from 'react';
import { fmt, calcLate, getDaysLateFromISODate } from '../utils/helpers';

export function EMIDataSheet({ loan, onUpdateEMI, canEdit, onGenerateReceipt, onSendWhatsApp }) {
  const [expandedEMI, setExpandedEMI] = useState(null);
  
  const emiSchedule = loan.emiSchedule || [];
  const totalPayable = (loan.emi || 0) * emiSchedule.length;
  const totalReceived = emiSchedule.reduce((sum, e) => sum + (parseFloat(e.amountReceived) || 0), 0);
  
  // Calculate total late charges only for EMIs where late charge is applied and payment is late
  const totalLate = emiSchedule.reduce((sum, e) => {
    if (!e.lateChargeApplied) return sum; // Only count if toggle is ON
    
    const daysLate = e.dateOfPayment 
      ? getDaysLateFromISODate(e.dueDate) 
      : 0;
    
    const lateCharge = daysLate > 0 ? calcLate(e.emi, daysLate, loan.interestRate || 3) : 0;
    return sum + lateCharge;
  }, 0);
  
  const totalBalance = totalPayable - totalReceived;
  const paidCount = emiSchedule.filter(e => {
    const received = parseFloat(e.amountReceived) || 0;
    return received >= (e.emi || 0) && received > 0;
  }).length;
  const percentComplete = totalPayable > 0 ? Math.min(100, Math.round((totalReceived / totalPayable) * 100)) : 0;

  const toggleExpand = (idx) => {
    setExpandedEMI(expandedEMI === idx ? null : idx);
  };

  const handleAmountChange = (idx, value) => {
    const emi = emiSchedule[idx];
    if (onUpdateEMI && canEdit) {
      onUpdateEMI(idx, { ...emi, amountReceived: parseFloat(value) || 0 });
    }
  };

  const handleDateChange = (idx, value) => {
    const emi = emiSchedule[idx];
    if (onUpdateEMI && canEdit) {
      onUpdateEMI(idx, { ...emi, dateOfPayment: value });
    }
  };

  const handlePaymentModeChange = (idx, value) => {
    const emi = emiSchedule[idx];
    if (onUpdateEMI && canEdit) {
      onUpdateEMI(idx, { ...emi, paymentMode: value });
    }
  };

  const handleLateChargeToggle = (idx, checked) => {
    const emi = emiSchedule[idx];
    if (onUpdateEMI && canEdit) {
      onUpdateEMI(idx, { ...emi, lateChargeApplied: checked });
    }
  };

  return (
    <div className="sblk">
      <div className="sbhdr">
        <h3>📊 EMI Payment Sheet</h3>
        {canEdit && (
          <button className="btn-sub" style={{ marginLeft: '12px' }}>
            💾 Save Changes
          </button>
        )}
      </div>

      {/* Progress Section */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--gray)' }}>
            {paidCount} of {emiSchedule.length} EMIs paid
          </span>
          <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--accent)' }}>
            {percentComplete}%
          </span>
        </div>
        <div className="emi-progress-bar">
          <div 
            className="emi-progress-fill" 
            style={{ width: `${percentComplete}%` }}
          ></div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="emi-summary">
        <div className="emi-sum-card">
          <div className="ls">Total Payable</div>
          <div className="vs" style={{ color: 'var(--navy)' }}>₹{fmt(totalPayable)}</div>
        </div>
        <div className="emi-sum-card">
          <div className="ls">Received</div>
          <div className="vs" style={{ color: 'var(--green)' }}>₹{fmt(totalReceived)}</div>
        </div>
        <div className="emi-sum-card">
          <div className="ls">Balance</div>
          <div className="vs" style={{ color: totalBalance <= 0 ? 'var(--green)' : 'var(--red)' }}>
            ₹{fmt(totalBalance)}
          </div>
        </div>
        <div className="emi-sum-card">
          <div className="ls">Late Charges</div>
          <div className="vs" style={{ color: 'var(--red)' }}>₹{fmt(totalLate)}</div>
        </div>
      </div>

      {/* EMI Cards */}
      <div className="emi-cards">
        {emiSchedule.map((emi, idx) => {
          const received = parseFloat(emi.amountReceived) || 0;
          const emiAmount = parseFloat(emi.emi) || 0;
          const remaining = Math.max(0, emiAmount - received);
          const daysLate = emi.dateOfPayment ? getDaysLateFromISODate(emi.dueDate) : 0;
          const lateCharge = daysLate > 0 ? calcLate(emiAmount, daysLate, loan.interestRate || 3) : 0;

          const isPaid = received >= emiAmount && received > 0;
          const isPartial = received > 0 && received < emiAmount;
          const isLate = emi.lateChargeApplied && daysLate > 0;
          const isPending = !isPaid && !isPartial;
          const isOverdue = new Date(emi.dueDate) < new Date() && received === 0;

          let cardClass = '';
          let statusText = '';
          let statusColor = '';

          if (isPaid) {
            cardClass = 'paid';
            statusText = '✓ Paid';
            statusColor = '#dcfce7';
          } else if (isLate) {
            cardClass = 'late';
            statusText = '⚠ Late';
            statusColor = '#fee2e2';
          } else if (isPartial) {
            cardClass = 'partial';
            statusText = `◑ Partial (₹${fmt(received)})`;
            statusColor = '#fef9c3';
          } else {
            statusText = 'Pending';
            statusColor = 'var(--light)';
          }

          const paymentModeIcon = {
            cash: '💵',
            upi: '📱',
            other: '🏦'
          }[emi.paymentMode] || '';

          const isExpanded = expandedEMI === idx;

          return (
            <div 
              key={idx} 
              className={`emi-row-card ${cardClass}`}
              style={{ borderColor: cardClass === 'paid' ? '#86efac' : cardClass === 'late' ? '#fca5a5' : cardClass === 'partial' ? '#fde047' : 'var(--border)' }}
            >
              {/* Card Header */}
              <div 
                className="emi-row-hdr"
                onClick={() => toggleExpand(idx)}
                style={{ cursor: 'pointer' }}
              >
                <div 
                  className="emi-row-num"
                  style={{
                    background: isOverdue ? '#fee2e2' : 'var(--light)',
                    color: isOverdue ? '#dc2626' : 'var(--gray)'
                  }}
                >
                  {idx + 1}
                </div>
                <div className="emi-row-month">{emi.dueDate}</div>
                <span 
                  className="cbadge"
                  style={{
                    background: statusColor,
                    color: isPaid ? '#15803d' : isLate ? '#991b1b' : isPartial ? '#854d0e' : 'var(--gray)'
                  }}
                >
                  {statusText}
                </span>
                {daysLate > 0 && emi.lateChargeApplied && (
                  <span 
                    style={{
                      fontSize: '11px',
                      fontWeight: '700',
                      padding: '3px 10px',
                      borderRadius: '20px',
                      background: '#fee2e2',
                      color: '#dc2626',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    ⚡ Late: ₹{fmt(lateCharge)}
                  </span>
                )}
                {paymentModeIcon && (
                  <span style={{ fontSize: '12px', fontWeight: '600' }}>
                    {paymentModeIcon} {emi.paymentMode?.charAt(0).toUpperCase() + emi.paymentMode?.slice(1)}
                  </span>
                )}
                {received > 0 && (
                  <button 
                    className="tbtn"
                    onClick={(e) => { e.stopPropagation(); onGenerateReceipt && onGenerateReceipt(emi, idx); }}
                    title="Generate PDF Receipt"
                    style={{ fontSize: '12px', padding: '4px 8px' }}
                  >
                    📄
                  </button>
                )}
                {loan.custPhone && (
                  <button 
                    className="tbtn"
                    onClick={(e) => { e.stopPropagation(); onSendWhatsApp && onSendWhatsApp(emi, idx); }}
                    title="Send WhatsApp Reminder"
                    style={{ fontSize: '12px', padding: '4px 8px' }}
                  >
                    💬
                  </button>
                )}
                <div className="emi-row-amt">₹{fmt(emiAmount)}</div>
                <div style={{ fontSize: '18px', color: 'var(--gray)', marginLeft: '4px' }}>
                  {isExpanded ? '▲' : '▼'}
                </div>
              </div>

              {/* Card Body - Expandable */}
              {isExpanded && (
                <div className="emi-row-body" style={{ display: 'grid', gap: '10px', padding: '0 15px 14px' }}>
                  <div>
                    <div className="emi-field-lbl">Amount Received</div>
                    <input
                      type="number"
                      className="ei"
                      placeholder="Enter amount"
                      value={received || ''}
                      onChange={(e) => handleAmountChange(idx, e.target.value)}
                      disabled={!canEdit}
                      style={{ width: '100%', marginTop: '4px', opacity: canEdit ? 1 : 0.5, cursor: canEdit ? 'text' : 'not-allowed' }}
                    />
                  </div>
                  <div>
                    <div className="emi-field-lbl">Date of Payment</div>
                    <input
                      type="date"
                      className="ei"
                      value={emi.dateOfPayment || ''}
                      onChange={(e) => handleDateChange(idx, e.target.value)}
                      disabled={!canEdit}
                      style={{ width: '100%', marginTop: '4px', opacity: canEdit ? 1 : 0.5, cursor: canEdit ? 'text' : 'not-allowed' }}
                    />
                  </div>
                  <div>
                    <div className="emi-field-lbl">Payment Mode</div>
                    <select
                      className="ei"
                      value={emi.paymentMode || ''}
                      onChange={(e) => handlePaymentModeChange(idx, e.target.value)}
                      disabled={!canEdit}
                      style={{ width: '100%', marginTop: '4px', opacity: canEdit ? 1 : 0.5, cursor: canEdit ? 'pointer' : 'not-allowed' }}
                    >
                      <option value="">-- Select Mode --</option>
                      <option value="cash">💵 Cash</option>
                      <option value="upi">📱 UPI</option>
                      <option value="other">🏦 Other</option>
                    </select>
                  </div>
                  <div>
                    <div className="emi-field-lbl">Remaining for This EMI</div>
                    <div 
                      className="emi-field-val"
                      style={{ color: remaining <= 0 ? 'var(--green)' : 'var(--red)', marginTop: '4px' }}
                    >
                      ₹{fmt(remaining)}
                    </div>
                  </div>

                  {/* Late Charge Section */}
                  {daysLate > 0 && (
                    <>
                      <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '12px', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={emi.lateChargeApplied || false}
                            onChange={(e) => handleLateChargeToggle(idx, e.target.checked)}
                            disabled={!canEdit}
                            style={{ cursor: canEdit ? 'pointer' : 'not-allowed', width: '16px', height: '16px' }}
                          />
                          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--navy)' }}>
                            Apply Late Charge
                          </span>
                        </label>
                        {emi.lateChargeApplied && (
                          <span style={{ fontSize: '13px', fontWeight: '700', color: '#dc2626' }}>
                            ₹{fmt(lateCharge)}
                          </span>
                        )}
                      </div>

                      <div style={{ gridColumn: '1 / -1', background: emi.lateChargeApplied ? '#fee2e2' : '#f0fdf4', border: `1px solid ${emi.lateChargeApplied ? '#fca5a5' : '#86efac'}`, borderRadius: '10px', padding: '12px 14px', marginTop: '8px' }}>
                        <div style={{ display: 'grid', gap: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--gray)' }}>
                              Days Late
                            </span>
                            <span style={{ fontSize: '14px', fontWeight: '800', color: emi.lateChargeApplied ? '#dc2626' : '#15803d' }}>
                              {daysLate} days
                            </span>
                          </div>
                          {emi.lateChargeApplied && (
                            <>
                              <div style={{ fontSize: '10px', color: '#666', fontStyle: 'italic' }}>
                                Charge: EMI × 3% ÷ 30 × {daysLate} days
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid rgba(0,0,0,0.1)' }}>
                                <span style={{ fontSize: '12px', fontWeight: '600', color: '#991b1b' }}>
                                  Late Charge Amount
                                </span>
                                <span style={{ fontSize: '15px', fontWeight: '800', color: '#dc2626' }}>
                                  ₹{fmt(lateCharge)}
                                </span>
                              </div>
                            </>
                          )}
                          {!emi.lateChargeApplied && (
                            <div style={{ fontSize: '11px', color: '#15803d', fontWeight: '600' }}>
                              ✓ Late charge is OFF
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
