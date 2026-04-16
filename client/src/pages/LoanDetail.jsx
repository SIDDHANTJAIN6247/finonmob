import React, { useState, useMemo } from 'react'
import { useApp } from '../hooks/useApp'
import Header from '../components/Header'
import { fmt, calcDaysLate } from '../lib/functions'

export default function LoanDetail() {
  const { selectedReg, setCurrentView, currentRole } = useApp()
  const [activeTab, setActiveTab] = useState('info')

  const loanStats = useMemo(() => {
    if (!selectedReg?.emiSchedule) return { paid: 0, pending: 0, overdue: 0 }
    
    const now = new Date()
    let paid = 0, pending = 0, overdue = 0
    
    selectedReg.emiSchedule.forEach(emi => {
      if (emi.paid) {
        paid++
      } else {
        const daysLate = calcDaysLate(new Date(emi.dueDate), now)
        if (daysLate > 0) {
          overdue++
        } else {
          pending++
        }
      }
    })
    
    return { paid, pending, overdue }
  }, [selectedReg])

  if (!selectedReg) {
    return (
      <>
        <Header />
        <div className="mc">
          <div className="nores">No loan selected.</div>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="mc">
        <button className="btn-back" onClick={() => setCurrentView('loans')}>← Back</button>

        <div className="dcard">
          <div className="dhdr">
            <div>
              <div className="dreg">{selectedReg.regNo}</div>
              <div className="dname">{selectedReg.customerName}</div>
            </div>
            <span className={`sbadge ${selectedReg.status === 'active' ? 's-act' : 's-cls'}`}>
              {selectedReg.status === 'active' ? 'Active' : 'Closed'}
            </span>
          </div>

          {/* Tabs */}
          <div className="tabs">
            {[
              { id: 'info', label: 'Loan Info' },
              { id: 'schedule', label: 'EMI Schedule' },
              { id: 'audit', label: 'Audit Log' }
            ].map(tab => (
              <button
                key={tab.id}
                className={`tab ${activeTab === tab.id ? 'tab-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Loan Info Tab */}
          {activeTab === 'info' && (
            <div>
              <div className="igrid">
                <div className="iitem">
                  <div className="lb">Loan Amount</div>
                  <div className="vl">₹ {fmt(selectedReg.loanAmount || 0)}</div>
                </div>
                <div className="iitem">
                  <div className="lb">EMI Amount</div>
                  <div className="vl">₹ {fmt(selectedReg.emiAmount || 0)}</div>
                </div>
                <div className="iitem">
                  <div className="lb">Tenure</div>
                  <div className="vl">{selectedReg.tenure || 0} months</div>
                </div>
                <div className="iitem">
                  <div className="lb">Interest Rate</div>
                  <div className="vl">{selectedReg.interestRate || 0}% p.a.</div>
                </div>
                <div className="iitem">
                  <div className="lb">Vehicle</div>
                  <div className="vl">{selectedReg.vehicleMake || 'N/A'} {selectedReg.vehicleModel || ''}</div>
                </div>
                <div className="iitem">
                  <div className="lb">Reg Number</div>
                  <div className="vl">{selectedReg.vehicleReg || 'N/A'}</div>
                </div>
                <div className="iitem">
                  <div className="lb">Phone</div>
                  <div className="vl">{selectedReg.phone || 'N/A'}</div>
                </div>
                <div className="iitem">
                  <div className="lb">Address</div>
                  <div className="vl">{selectedReg.address || 'N/A'}</div>
                </div>
              </div>

              {/* EMI Stats */}
              <div className="stats-grid">
                <div className="stat">
                  <div className="stat-val" style={{ color: '#16a34a' }}>{loanStats.paid}</div>
                  <div className="stat-label">Paid EMIs</div>
                </div>
                <div className="stat">
                  <div className="stat-val">{loanStats.pending}</div>
                  <div className="stat-label">Pending EMIs</div>
                </div>
                <div className="stat">
                  <div className="stat-val" style={{ color: '#ef4444' }}>{loanStats.overdue}</div>
                  <div className="stat-label">Overdue EMIs</div>
                </div>
              </div>
            </div>
          )}

          {/* EMI Schedule Tab */}
          {activeTab === 'schedule' && (
            <div className="sched-container">
              {selectedReg.emiSchedule && selectedReg.emiSchedule.length > 0 ? (
                <table className="sched-table">
                  <thead>
                    <tr>
                      <th>EMI #</th>
                      <th>Due Date</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedReg.emiSchedule.map((emi, idx) => (
                      <tr key={idx} className={emi.paid ? 'row-paid' : ''}>
                        <td>#{idx + 1}</td>
                        <td>{new Date(emi.dueDate).toLocaleDateString('en-IN')}</td>
                        <td>₹ {fmt(emi.amount)}</td>
                        <td>
                          <span className={`badge ${emi.paid ? 'badge-paid' : 'badge-pending'}`}>
                            {emi.paid ? '✓ Paid' : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="emsg">No EMI schedule available</div>
              )}
            </div>
          )}

          {/* Audit Log Tab */}
          {activeTab === 'audit' && (
            <div className="audit-container">
              {selectedReg.auditLog && selectedReg.auditLog.length > 0 ? (
                <div className="audit-log">
                  {selectedReg.auditLog.map((log, idx) => (
                    <div key={idx} className="audit-entry">
                      <div className="ae-time">
                        {new Date(log.timestamp).toLocaleDateString('en-IN')} {' '}
                        {new Date(log.timestamp).toLocaleTimeString('en-IN')}
                      </div>
                      <div className="ae-action">{log.action}</div>
                      <div className="ae-details">{log.details}</div>
                      <div className="ae-user">by {log.user || 'System'}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="emsg">No audit log available</div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
