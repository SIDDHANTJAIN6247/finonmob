import React, { useState } from 'react';
import { useApp } from '../hooks/useApp';
import { fmt, calcLoanBalance } from '../utils/helpers';

export function ClosedLoans() {
  const { regs, setSelectedReg, setCurrentView } = useApp();
  const [filterStatus, setFilterStatus] = useState('all'); // all, settled, refinanced, defaulted
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClosedLoan, setSelectedClosedLoan] = useState(null);

  // Filter closed loans (loans marked as closed/settled)
  const closedLoans = regs.filter((loan) => {
    const isClosed = loan.closed || loan.settled || loan.refinanced;
    if (!isClosed) return false;

    // Apply status filter
    if (filterStatus === 'settled' && !loan.settled) return false;
    if (filterStatus === 'refinanced' && !loan.refinanced) return false;
    if (filterStatus === 'defaulted' && !loan.defaulted) return false;

    // Apply search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        loan.regNo.toLowerCase().includes(q) ||
        loan.custName.toLowerCase().includes(q) ||
        loan.custPhone.includes(q)
      );
    }

    return true;
  });

  const handleViewDetails = (loan) => {
    setSelectedReg(loan);
    setCurrentView('loan');
  };

  const SettlementCard = ({ loan }) => {
    const balance = calcLoanBalance(loan);
    const totalPaid = loan.emiSchedule.reduce((sum, emi) => {
      if (emi.payments) {
        return sum + emi.payments.reduce((s, p) => s + p.amount, 0);
      }
      return sum + (emi.paid ? emi.emi : 0);
    }, 0);

    return (
      <div
        style={{
          padding: '16px',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          background: 'white',
          marginBottom: '12px',
          cursor: 'pointer',
          transition: 'all 200ms',
        }}
        onClick={() => handleViewDetails(loan)}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
          <div>
            <div style={{ fontWeight: '700', fontSize: '15px' }}>{loan.custName}</div>
            <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '4px' }}>
              Reg: {loan.regNo} • Phone: {loan.custPhone}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            {loan.settled && (
              <span
                style={{
                  background: '#dcfce7',
                  color: '#15803d',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: '600',
                }}
              >
                ✅ Settled
              </span>
            )}
            {loan.refinanced && (
              <span
                style={{
                  background: '#dbeafe',
                  color: '#1e40af',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: '600',
                  marginLeft: '8px',
                }}
              >
                🔄 Refinanced
              </span>
            )}
            {loan.defaulted && (
              <span
                style={{
                  background: '#fee2e2',
                  color: '#991b1b',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: '600',
                  marginLeft: '8px',
                }}
              >
                ❌ Defaulted
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', fontSize: '12px', marginBottom: '12px' }}>
          <div>
            <div style={{ color: 'var(--gray)' }}>Original Loan</div>
            <div style={{ fontWeight: '600' }}>₹{fmt(loan.loanAmount)}</div>
          </div>
          <div>
            <div style={{ color: 'var(--gray)' }}>Total Paid</div>
            <div style={{ fontWeight: '600' }}>₹{fmt(totalPaid)}</div>
          </div>
          <div>
            <div style={{ color: 'var(--gray)' }}>Tenure</div>
            <div style={{ fontWeight: '600' }}>{loan.tenure} months</div>
          </div>
          <div>
            <div style={{ color: 'var(--gray)' }}>Closed On</div>
            <div style={{ fontWeight: '600', color: '#15803d' }}>{loan.settledDate || loan.refinancedDate || '-'}</div>
          </div>
        </div>

        {loan.settledDate && (
          <div style={{ padding: '8px', background: '#f5f7fa', borderRadius: '6px', fontSize: '11px', marginBottom: '8px' }}>
            <strong>Settlement Notes:</strong> {loan.settlementNotes || 'No notes'}
          </div>
        )}

        {loan.refinanced && (
          <div style={{ padding: '8px', background: '#dbeafe', borderRadius: '6px', fontSize: '11px' }}>
            <strong>Refinance Balance:</strong> ₹{fmt(loan.refinanceBalance)} • <strong>New EMI:</strong> ₹{fmt(loan.newEMI)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mc">
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '700' }}>🏁 Closed Loans</h2>
          <button
            className="btn-back"
            onClick={() => setCurrentView('home')}
            style={{ padding: '8px 16px', fontSize: '13px' }}
          >
            ← Back
          </button>
        </div>

        {/* Summary Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '16px' }}>
          <div style={{ padding: '12px', background: 'var(--light)', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: 'var(--gray)' }}>Total Closed</div>
            <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--navy)' }}>{closedLoans.length}</div>
          </div>
          <div style={{ padding: '12px', background: '#dcfce7', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: '#15803d' }}>Settled</div>
            <div style={{ fontSize: '18px', fontWeight: '700', color: '#15803d' }}>
              {closedLoans.filter((l) => l.settled).length}
            </div>
          </div>
          <div style={{ padding: '12px', background: '#dbeafe', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: '#1e40af' }}>Refinanced</div>
            <div style={{ fontSize: '18px', fontWeight: '700', color: '#1e40af' }}>
              {closedLoans.filter((l) => l.refinanced).length}
            </div>
          </div>
          <div style={{ padding: '12px', background: '#fee2e2', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: '#991b1b' }}>Defaulted</div>
            <div style={{ fontSize: '18px', fontWeight: '700', color: '#991b1b' }}>
              {closedLoans.filter((l) => l.defaulted).length}
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {['all', 'settled', 'refinanced', 'defaulted'].map((status) => (
          <button
            key={status}
            className={`sbtn ${filterStatus === status ? 'active' : ''}`}
            onClick={() => setFilterStatus(status)}
            style={{
              padding: '8px 16px',
              background: filterStatus === status ? 'var(--accent)' : 'var(--light)',
              color: filterStatus === status ? 'white' : 'var(--navy)',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '600',
              transition: 'all 150ms',
            }}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Search */}
      <div style={{ marginBottom: '16px' }}>
        <input
          type="text"
          placeholder="🔍 Search by name, phone, or registration..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            fontSize: '13px',
          }}
        />
      </div>

      {/* Closed Loans List */}
      {closedLoans.length > 0 ? (
        <div>
          {closedLoans.map((loan, idx) => (
            <SettlementCard key={idx} loan={loan} />
          ))}
        </div>
      ) : (
        <div
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            color: 'var(--gray)',
            background: 'var(--light)',
            borderRadius: '12px',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔍</div>
          <div style={{ fontWeight: '600', marginBottom: '4px' }}>No Closed Loans Found</div>
          <div style={{ fontSize: '13px' }}>Settled or refinanced loans will appear here</div>
        </div>
      )}

      {/* Footer */}
      <div
        style={{
          marginTop: '24px',
          padding: '16px',
          background: 'var(--light)',
          borderRadius: '8px',
          textAlign: 'center',
          fontSize: '12px',
          color: 'var(--gray)',
        }}
      >
        <strong>Quick Tip:</strong> Loans marked as settled, refinanced, or defaulted appear in this section. Manage them here!
      </div>
    </div>
  );
}
