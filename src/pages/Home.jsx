import React from 'react';
import { useApp } from '../hooks/useApp';
import { fmt, calcNPARisk, getDaysLateFromISODate, calcLate } from '../utils/helpers';

export function Home() {
  const { regs, setCurrentView, setSelectedReg, brandConfig, setShowSettingsModal } = useApp();

  const handleNewLoan = () => {
    setSelectedReg(null);
    setCurrentView('new');
  };

  const handleViewLoans = () => {
    setCurrentView('oldLoans');
  };

  const handleClosedLoans = () => {
    setCurrentView('closedLoans');
  };

  const handleReminders = () => {
    setCurrentView('reminders');
  };

  // Analytics calculations
  const activeLoanCount = regs.filter(r => !r.closed && !r.settled && !r.refinanced).length;
  const closedCount = regs.filter(r => r.closed || r.settled || r.refinanced).length;
  
  const totalLoanAmount = regs.reduce((sum, r) => sum + (r.loanAmount || 0), 0);
  const totalEMIPending = regs
    .filter(r => !r.closed && !r.settled)
    .reduce((sum, r) => {
      const pendingEmis = r.emiSchedule?.filter(e => !e.paid) || [];
      return sum + pendingEmis.reduce((s, e) => s + (e.emi || 0), 0);
    }, 0);

  const totalCollected = regs.reduce((sum, r) => {
    const collected = r.emiSchedule?.reduce((s, e) => {
      if (e.payments) {
        return s + e.payments.reduce((p, payment) => p + payment.amount, 0);
      }
      return s + (e.paid ? e.emi : 0);
    }, 0) || 0;
    return sum + collected;
  }, 0);

  // NPA Analysis
  const npaLoans = regs.filter(r => {
    const risk = calcNPARisk(r);
    return risk.risk === 'risky' || risk.risk === 'critical';
  });

  const npaAmount = npaLoans.reduce((sum, r) => sum + (r.loanAmount || 0), 0);

  // Due EMIs
  const dueEmis = regs
    .filter(r => !r.closed && !r.settled)
    .flatMap((r, rIdx) => 
      (r.emiSchedule || []).map((e, eIdx) => ({
        ...e,
        regNo: r.regNo,
        custName: r.custName,
        daysLate: getDaysLateFromISODate(e.dueDate),
        loanIdx: rIdx,
        emiIdx: eIdx,
        loan: r,
      }))
    )
    .filter(e => !e.paid && e.daysLate >= 0)
    .sort((a, b) => b.daysLate - a.daysLate);

  const overdueEmis = dueEmis.filter(e => e.daysLate > 0);
  const pendingEmis = dueEmis.filter(e => e.daysLate <= 0);

  // Reminders needed (payment coming due in next 7 days)
  const upcomingReminders = regs
    .filter(r => !r.closed && !r.settled)
    .flatMap((r) =>
      (r.emiSchedule || [])
        .map((e, idx) => ({
          ...e,
          regNo: r.regNo,
          custName: r.custName,
          emiIdx: idx,
          daysUntilDue: Math.ceil((new Date(e.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
        }))
        .filter(e => !e.paid && e.daysUntilDue > 0 && e.daysUntilDue <= 7)
    );

  // Collection stats
  const collectionRate = totalLoanAmount > 0 ? ((totalCollected / totalLoanAmount) * 100).toFixed(1) : 0;

  // EMI Status Distribution
  const totalEmis = regs.reduce((sum, r) => sum + (r.emiSchedule?.length || 0), 0);
  const paidEmis = regs.reduce((sum, r) => {
    return sum + (r.emiSchedule?.filter(e => e.paid)?.length || 0);
  }, 0);
  const pendingEmiCount = totalEmis - paidEmis;

  return (
    <div className="mc" style={{ position: 'relative' }}>
      <button 
        className="btn-back" 
        onClick={() => setCurrentView('home')}
        style={{ marginBottom: '16px', visibility: 'hidden', pointerEvents: 'none' }}
      >
        ← Back
      </button>
      <div className="greet">Welcome Back, {brandConfig?.firmName || 'User'}</div>
      <div className="greet-sub">Finance Management System Dashboard</div>

      {/* Key Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '40px' }}>
        {/* Quick Stats */}
        <div className="ocard" onClick={handleViewLoans} style={{ cursor: 'pointer' }}>
          <div className="ic">📋</div>
          <h2>Active Loans</h2>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'var(--blue)', marginBottom: '8px' }}>
            {activeLoanCount}
          </div>
          <p>₹{fmt(totalLoanAmount)} total portfolio</p>
        </div>

        <div className="ocard" style={{ cursor: 'pointer', background: 'linear-gradient(135deg, #e0f2fe, #cffafe)', borderLeft: '4px solid #0284c7' }} onClick={handleViewLoans}>
          <div className="ic">🚗</div>
          <h2>Loan Records</h2>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#0284c7', marginBottom: '8px' }}>
            {activeLoanCount}
          </div>
          <p>Registered vehicles • Fill EMI payments</p>
        </div>

        <div className="ocard" onClick={handleClosedLoans} style={{ cursor: 'pointer' }}>
          <div className="ic">✅</div>
          <h2>Closed Loans</h2>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'var(--green)', marginBottom: '8px' }}>
            {closedCount}
          </div>
          <p>Successfully completed/refinanced</p>
        </div>

        <div className="ocard" style={{ cursor: 'pointer', borderLeft: '4px solid #d32f2f' }}>
          <div className="ic">⚠️</div>
          <h2>NPA Risk</h2>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#d32f2f', marginBottom: '8px' }}>
            {npaLoans.length}
          </div>
          <p>₹{fmt(npaAmount)} at risk</p>
        </div>

        <div className="ocard" onClick={handleNewLoan} style={{ cursor: 'pointer' }}>
          <div className="ic">➕</div>
          <h2>New Loan</h2>
          <p>Register a new vehicle loan</p>
        </div>
      </div>

      {/* Loan Records - Registered Vehicles */}
      {activeLoanCount > 0 && (
        <div style={{ padding: '24px', background: 'white', borderRadius: '14px', border: '1.5px solid var(--border)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <div style={{ fontSize: '24px' }}>🚗</div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--navy)' }}>Registered Vehicles</h3>
          </div>
          
          <div style={{ display: 'grid', gap: '10px', maxHeight: '400px', overflowY: 'auto' }}>
            {regs.filter(r => !r.closed && !r.settled && !r.refinanced).map((loan, idx) => {
              const risk = calcNPARisk(loan);
              const pendingEmis = loan.emiSchedule?.filter(e => !e.paid) || [];
              const totalPending = pendingEmis.reduce((s, e) => s + (e.emi || 0), 0);
              
              return (
                <div
                  key={idx}
                  onClick={() => {
                    setSelectedReg(loan);
                    setCurrentView('loan');
                  }}
                  style={{
                    padding: '14px 16px',
                    background: '#f8faff',
                    border: '1.5px solid var(--border)',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'all 0.18s',
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = '#e8f0fe';
                    e.currentTarget.style.borderColor = 'var(--accent)';
                    e.currentTarget.style.transform = 'translateX(4px)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = '#f8faff';
                    e.currentTarget.style.borderColor = 'var(--border)';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '6px' }}>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--navy)' }}>
                        {loan.regNo}
                      </div>
                      <div style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        background: risk.risk === 'critical' ? '#fee2e2' : risk.risk === 'risky' ? '#fef3c7' : '#dcfce7',
                        color: risk.risk === 'critical' ? '#991b1b' : risk.risk === 'risky' ? '#92400e' : '#15803d',
                      }}>
                        {risk.label}
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--gray)', marginBottom: '4px' }}>
                      👤 {loan.custName}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--gray)' }}>
                      🚙 {loan.vehicleModel}
                    </div>
                  </div>
                  
                  <div style={{ textAlign: 'right', minWidth: '120px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--navy)', marginBottom: '4px' }}>
                      ₹{fmt(loan.loanAmount)}
                    </div>
                    <div style={{
                      fontSize: '11px',
                      fontWeight: '600',
                      color: pendingEmis.length > 0 ? '#f59e0b' : '#15803d',
                      paddingBottom: '4px'
                    }}>
                      {pendingEmis.length} EMI pending
                    </div>
                    {totalPending > 0 && (
                      <div style={{ fontSize: '10px', color: '#f59e0b', fontWeight: '600' }}>
                        ₹{fmt(totalPending)} due
                      </div>
                    )}
                  </div>
                  
                  <div style={{ fontSize: '20px', marginLeft: '12px' }}>→</div>
                </div>
              );
            })}
          </div>
          
          <div style={{ marginTop: '12px', padding: '12px', background: '#e8f0fe', borderRadius: '8px', fontSize: '12px', color: '#0284c7', fontWeight: '600' }}>
            💡 Click on any vehicle to view details and fill EMI payments
          </div>
        </div>
      )}

      {/* Collections Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <div style={{ color: 'var(--gray)', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>Total Disbursed</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--navy)' }}>₹{fmt(totalLoanAmount)}</div>
          <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>{activeLoanCount} active loans</div>
        </div>

        <div style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <div style={{ color: 'var(--gray)', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>Total Collected</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#15803d' }}>₹{fmt(totalCollected)}</div>
          <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>{collectionRate}% collection rate</div>
        </div>

        <div style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <div style={{ color: 'var(--gray)', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>Pending EMI</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#f59e0b' }}>₹{fmt(totalEMIPending)}</div>
          <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>{pendingEmiCount} EMIs outstanding</div>
        </div>

        <div style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <div style={{ color: 'var(--gray)', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>EMI Status</div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--navy)' }}>{paidEmis}/{totalEmis}</div>
          <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '4px' }}>EMIs paid on time</div>
        </div>
      </div>

      {/* Status Distribution Chart */}
      <div style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '24px' }}>
        <div style={{ fontWeight: '600', marginBottom: '16px' }}>📊 EMI Status Distribution</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <div style={{ textAlign: 'center', padding: '12px', background: '#dcfce7', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#15803d' }}>{paidEmis}</div>
            <div style={{ fontSize: '11px', color: '#15803d', marginTop: '4px' }}>Paid</div>
          </div>
          <div style={{ textAlign: 'center', padding: '12px', background: '#fef3c7', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#92400e' }}>{pendingEmiCount}</div>
            <div style={{ fontSize: '11px', color: '#92400e', marginTop: '4px' }}>Pending</div>
          </div>
          <div style={{ textAlign: 'center', padding: '12px', background: '#fee2e2', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#991b1b' }}>{overdueEmis.length}</div>
            <div style={{ fontSize: '11px', color: '#991b1b', marginTop: '4px' }}>Overdue</div>
          </div>
        </div>
      </div>

      {/* Overdue EMIs Alert */}
      {overdueEmis.length > 0 && (
        <div style={{ padding: '16px', background: '#fee2e2', borderLeft: '4px solid #d32f2f', borderRadius: '8px', marginBottom: '24px' }}>
          <div style={{ fontWeight: '600', color: '#991b1b', marginBottom: '8px' }}>⚠️ {overdueEmis.length} Overdue EMIs</div>
          <div style={{ fontSize: '12px', color: '#991b1b' }}>
            {overdueEmis.slice(0, 3).map((emi, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>{emi.custName} (EMI #{emi.emiIdx + 1})</span>
                <span style={{ fontWeight: '600' }}>{emi.daysLate} days late • ₹{fmt(emi.emi)}</span>
              </div>
            ))}
            {overdueEmis.length > 3 && <div style={{ marginTop: '8px', fontWeight: '600' }}>+{overdueEmis.length - 3} more overdue</div>}
          </div>
        </div>
      )}

      {/* Upcoming Reminders */}
      {upcomingReminders.length > 0 && (
        <div style={{ padding: '16px', background: '#dbeafe', borderLeft: '4px solid #0284c7', borderRadius: '8px', marginBottom: '24px' }}>
          <div style={{ fontWeight: '600', color: '#1e40af', marginBottom: '8px' }}>🔔 {upcomingReminders.length} Upcoming Reminders</div>
          <div style={{ fontSize: '12px', color: '#1e40af' }}>
            {upcomingReminders.slice(0, 3).map((r, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>{r.custName} - {r.dueDate}</span>
                <span style={{ fontWeight: '600' }}>Due in {r.daysUntilDue} days</span>
              </div>
            ))}
            {upcomingReminders.length > 3 && <div style={{ marginTop: '8px', fontWeight: '600' }}>+{upcomingReminders.length - 3} more</div>}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div style={{ marginTop: '32px', padding: '24px', background: 'var(--white)', borderRadius: '12px', border: '1px solid var(--border)' }}>
        <h3 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>Quick Access</h3>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button className="btn-sub" onClick={handleNewLoan}>
            ➕ New Registration
          </button>
          <button className="btn-sub" onClick={handleViewLoans}>
            📊 View All Loans
          </button>
          <button className="btn-sub" onClick={handleClosedLoans}>
            ✅ Closed Loans
          </button>
          <button className="btn-sub" onClick={handleReminders}>
            🔔 Payment Reminders
          </button>
          <button className="btn-sub" onClick={() => setShowSettingsModal(true)}>
            ⚙️ Settings
          </button>
        </div>
      </div>
    </div>
  );
}
