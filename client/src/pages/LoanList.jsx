import React, { useState, useCallback } from 'react'
import { useApp } from '../hooks/useApp'
import Header from '../components/Header'
import { normalizeRegNo, normalizeText, calcNPARisk } from '../lib/functions'

export default function LoanList() {
  const { regs, setCurrentView, setSelectedReg } = useApp()
  const [searchQuery, setSearchQuery] = useState('')

  const filteredRegs = regs.filter(r => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      r.regNo.toLowerCase().includes(q) ||
      (r.customerName || '').toLowerCase().includes(q) ||
      (r.phone || '').includes(q)
    )
  })

  const handleSelectReg = useCallback((reg) => {
    setSelectedReg(reg)
    setCurrentView('detail')
  }, [setSelectedReg, setCurrentView])

  return (
    <>
      <Header />
      <div className="mc">
        <div className="shdr">
          <button className="btn-back" onClick={() => setCurrentView('home')}>← Back</button>
          <h2 className="stitle">Loan Registrations</h2>
        </div>

        <div className="srow">
          <input
            type="text"
            placeholder="Search by reg no, name, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {filteredRegs.length === 0 ? (
          <div className="nores">No loans found.</div>
        ) : (
          <div className="rgrid">
            {filteredRegs.map(reg => (
              <div
                key={reg.regNo}
                className="rcard"
                onClick={() => handleSelectReg(reg)}
                style={{ cursor: 'pointer' }}
              >
                <div>
                  <div className="rnum">{reg.regNo}</div>
                  <div className="rname">{reg.customerName || 'N/A'}</div>
                </div>
                <span className={`sbadge ${reg.status === 'active' ? 's-act' : 's-cls'}`}>
                  {reg.status === 'active' ? 'Active' : 'Closed'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
