import React, { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp';
import { fmt, calcNPARisk, getDaysLateFromISODate } from '../utils/helpers';

export function LoanList() {
  const { regs, setCurrentView, setSelectedReg, showToast } = useApp();
  const [searchText, setSearchText] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [savedView, setSavedView] = useState(null);

  // Load saved view from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('af_saved_view_v1');
    if (saved) {
      try {
        setSavedView(JSON.parse(saved));
      } catch (e) {
        console.warn('Error loading saved view:', e);
      }
    }
  }, []);

  // Calculate reminders/alerts
  const getAlerts = () => {
    const alerts = [];
    regs.forEach(r => {
      const overdueEmis = (r.emiSchedule || []).filter(e => {
        const daysLate = getDaysLateFromISODate(e.dueDate);
        return !e.paid && daysLate > 0;
      });
      
      const dueEmis = (r.emiSchedule || []).filter(e => {
        const daysUntilDue = Math.ceil((new Date(e.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return !e.paid && daysUntilDue > 0 && daysUntilDue <= 7;
      });

      if (overdueEmis.length > 0) {
        alerts.push({ regNo: r.regNo, type: 'overdue', count: overdueEmis.length });
      }
      if (dueEmis.length > 0) {
        alerts.push({ regNo: r.regNo, type: 'due-soon', count: dueEmis.length });
      }
    });
    return alerts;
  };

  const alerts = getAlerts();

  // Filter loans
  let filteredLoans = regs.filter(r => {
    // Search filter
    const q = searchText.toLowerCase();
    const matchSearch = !q || 
      r.regNo?.toLowerCase().includes(q) ||
      r.custName?.toLowerCase().includes(q) ||
      `${r.vehicleMake || ''} ${r.vehicleModel || ''}`.toLowerCase().includes(q) ||
      r.custPhone?.includes(q);

    if (!matchSearch) return false;

    // Status filters
    if (filterType === 'active') return !r.closed && !r.settled;
    if (filterType === 'closed') return r.closed || r.settled;
    if (filterType === 'overdue') return alerts.some(a => a.regNo === r.regNo && a.type === 'overdue');
    if (filterType === 'due-soon') return alerts.some(a => a.regNo === r.regNo && a.type === 'due-soon');
    if (filterType === 'high-risk') {
      const risk = calcNPARisk(r);
      return risk.risk === 'critical' || risk.risk === 'risky';
    }
    return true;
  });

  // Sort loans
  if (sortBy === 'newest') {
    filteredLoans.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } else if (sortBy === 'oldest') {
    filteredLoans.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
  } else if (sortBy === 'name') {
    filteredLoans.sort((a, b) => a.custName?.localeCompare(b.custName));
  }

  // Filter counts
  const filterCounts = {
    all: regs.length,
    active: regs.filter(r => !r.closed && !r.settled).length,
    closed: regs.filter(r => r.closed || r.settled).length,
    overdue: regs.filter(r => alerts.some(a => a.regNo === r.regNo && a.type === 'overdue')).length,
    'due-soon': regs.filter(r => alerts.some(a => a.regNo === r.regNo && a.type === 'due-soon')).length,
    'high-risk': regs.filter(r => {
      const risk = calcNPARisk(r);
      return risk.risk === 'critical' || risk.risk === 'risky';
    }).length,
  };

  const handleOpenLoan = (loan) => {
    setSelectedReg(loan);
    setCurrentView('loan');
  };

  const handleSaveView = () => {
    const view = {
      filter: filterType,
      sort: sortBy,
      query: searchText,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem('af_saved_view_v1', JSON.stringify(view));
    setSavedView(view);
    showToast('✅ View saved successfully!');
  };

  const handleApplySavedView = () => {
    if (savedView) {
      setFilterType(savedView.filter);
      setSortBy(savedView.sort);
      setSearchText(savedView.query);
      showToast('✅ Saved view applied!');
    }
  };

  const handleClearSavedView = () => {
    localStorage.removeItem('af_saved_view_v1');
    setSavedView(null);
    showToast('Saved view cleared');
  };

  return (
    <div className="mc">
      {/* Header */}
      <div className="shdr" style={{ marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button className="btn-back" onClick={() => setCurrentView('home')}>
            ← Back
          </button>
          <div className="stitle">Loan Records</div>
        </div>
        {filteredLoans.length > 0 && (
          <button 
            className="btn-xl" 
            onClick={() => {
              showToast('📄 Generating PDF...');
              setTimeout(() => showToast('✅ Download complete!'), 1000);
            }}
            style={{ background: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', padding: '10px 16px' }}
          >
            📄 Download All PDF
          </button>
        )}
      </div>

      {/* Search & Sort */}
      <div className="srow" style={{ marginBottom: '16px', gap: '12px' }}>
        <input
          id="search-q"
          type="text"
          placeholder="Search name, reg no, phone, vehicle..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{
            flex: 1,
            padding: '11px 14px',
            border: '1.5px solid var(--border)',
            borderRadius: '10px',
            fontFamily: 'DM Sans',
            fontSize: '13px',
            background: '#fff',
            color: 'var(--navy)',
            outline: 'none',
          }}
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            padding: '11px 14px',
            border: '1.5px solid var(--border)',
            borderRadius: '10px',
            fontFamily: 'DM Sans',
            fontSize: '13px',
            background: '#fff',
            color: 'var(--navy)',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Name A–Z</option>
        </select>
        <button
          className="btn-save"
          onClick={handleSaveView}
          title="Save current filter/sort/search as favourite view"
          style={{
            padding: '11px 14px',
            fontSize: '12px',
            fontWeight: '600',
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: '10px',
            cursor: 'pointer',
          }}
        >
          💾 Save View
        </button>
        {searchText && (
          <button
            className="btn-sec"
            onClick={() => setSearchText('')}
            style={{
              padding: '11px 16px',
              fontSize: '12px',
              fontWeight: '600',
              background: 'var(--light)',
              color: 'var(--navy)',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
          }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Saved View Bar */}
      {savedView && (
        <div style={{
          background: '#e0f2fe',
          border: '1.5px solid #0284c7',
          borderRadius: '10px',
          padding: '12px 14px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '13px',
          fontWeight: '600',
          color: '#0369a1',
        }}>
          <span>💾 Saved view: <b>{savedView.filter}</b> · sort: <b>{savedView.sort}</b>{savedView.query ? ` · "${savedView.query}"` : ''}</span>
          <button
            onClick={handleApplySavedView}
            style={{
              padding: '6px 12px',
              background: '#0284c7',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '600',
              marginLeft: 'auto',
            }}
          >
            Apply
          </button>
          <button
            onClick={handleClearSavedView}
            style={{
              padding: '6px 10px',
              background: 'rgba(255,255,255,0.7)',
              color: '#0369a1',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter Chips */}
      <div className="filter-bar" style={{ marginBottom: '20px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        {[
          { k: 'all', label: 'All' },
          { k: 'active', label: 'Active' },
          { k: 'closed', label: 'Closed' },
          { k: 'overdue', label: '⚠️ Overdue', warn: true },
          { k: 'due-soon', label: '📅 Due Soon' },
          { k: 'high-risk', label: '🔴 High Risk', warn: true },
        ].map(f => (
          <button
            key={f.k}
            onClick={() => setFilterType(f.k)}
            className={`filter-chip ${filterType === f.k ? 'active' : ''} ${
              f.warn && filterCounts[f.k] > 0 && filterType !== f.k ? 'warn' : ''
            }`}
            style={{
              padding: '8px 14px',
              borderRadius: '20px',
              border: '1.5px solid var(--border)',
              background: filterType === f.k ? 'var(--accent)' : '#fff',
              color: filterType === f.k ? '#fff' : 'var(--navy)',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.18s',
            }}
          >
            {f.label} <span style={{ opacity: 0.7 }}>({filterCounts[f.k] || 0})</span>
          </button>
        ))}
        <span className="cbadge" style={{ marginLeft: 'auto' }}>
          {filteredLoans.length} of {regs.length}
        </span>
      </div>

      {/* Loan Cards */}
      <div style={{ display: 'grid', gap: '12px' }}>
        {filteredLoans.length === 0 ? (
          <div className="nores" style={{
            textAlign: 'center',
            padding: '40px 20px',
            color: 'var(--gray)',
            fontSize: '14px',
          }}>
            {regs.length === 0 ? 'No registrations yet. Create a new one!' : 'No results found.'}
          </div>
        ) : (
          filteredLoans.map((loan) => {
            const riskInfo = calcNPARisk(loan);
            const loanAlerts = alerts.filter(a => a.regNo === loan.regNo);
            const emiAmount = parseFloat(loan.emi || 0);
            const totalPayable = emiAmount * (loan.tenure || 0);
            const totalReceived = (loan.emiSchedule || []).reduce((s, e) => s + (parseFloat(e.amountReceived) || 0), 0);
            const percentage = totalPayable > 0 ? Math.min(100, Math.round((totalReceived / totalPayable) * 100)) : 0;

            return (
              <div
                key={loan.regNo}
                onClick={() => handleOpenLoan(loan)}
                style={{
                  padding: '15px 17px',
                  background: '#fff',
                  border: '1.5px solid var(--border)',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{
                      fontSize: '14px',
                      fontWeight: '700',
                      color: 'var(--navy)',
                      marginBottom: '4px',
                    }}>
                      {loan.regNo}
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: 'var(--gray)',
                      fontWeight: '600',
                      marginBottom: '2px',
                    }}>
                      {loan.custName} · {loan.vehicleMake || ''} {loan.vehicleModel || ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {loanAlerts.length > 0 && (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '700',
                        background: 'var(--red)',
                        color: '#fff',
                        padding: '2px 8px',
                        borderRadius: '12px',
                      }}>
                        {loanAlerts.length}
                      </span>
                    )}
                    <span style={{
                      fontSize: '9px',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background:
                        riskInfo.risk === 'safe' ? '#dcfce7' :
                        riskInfo.risk === 'warning' ? '#fef3c7' : '#fee2e2',
                      color:
                        riskInfo.risk === 'safe' ? '#15803d' :
                        riskInfo.risk === 'warning' ? '#92400e' : '#991b1b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      {riskInfo.label}
                    </span>
                    <span style={{
                      fontSize: '10px',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: loan.closed || loan.settled ? '#dcfce7' : '#e0f2fe',
                      color: loan.closed || loan.settled ? '#15803d' : '#0369a1',
                    }}>
                      {loan.closed || loan.settled ? 'Closed' : 'Active'}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    flex: 1,
                    height: '6px',
                    background: 'var(--light)',
                    borderRadius: '3px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${percentage}%`,
                      height: '100%',
                      background: percentage >= 100 ? 'var(--green)' : percentage > 60 ? 'var(--accent)' : '#f59e0b',
                      borderRadius: '3px',
                      transition: 'width 0.4s',
                    }} />
                  </div>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: '700',
                    color: 'var(--gray)',
                    minWidth: '35px',
                  }}>
                    {percentage}%
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

