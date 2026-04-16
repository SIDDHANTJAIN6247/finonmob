import React, { useState, useMemo } from 'react'
import { useApp } from '../hooks/useApp'
import Header from '../components/Header'
import {
  calcNPARisk,
  calcDaysLate,
  calcLateForEntry,
  fmt
} from '../lib/functions'

const MON = 30 // Average days in month

export default function Reminders() {
  const { regs, setCurrentView, selectedReg, setSelectedReg } = useApp()
  const [riskFilter, setRiskFilter] = useState('all')

  const alertsData = useMemo(() => {
    const alerts = []
    const now = new Date()

    regs.forEach(reg => {
      if (reg.status !== 'active') return

      const emiSchedule = reg.emiSchedule || []
      emiSchedule.forEach((emi, idx) => {
        if (emi.paid) return // Skip paid EMIs

        const dueDate = new Date(emi.dueDate)
        const daysOverdue = calcDaysLate(dueDate, now)

        if (daysOverdue > 0) {
          const lateCharge = calcLateForEntry(emi, daysOverdue)
          alerts.push({
            regNo: reg.regNo,
            customerName: reg.customerName,
            phone: reg.phone,
            emiNo: idx + 1,
            dueDate: dueDate,
            daysOverdue: daysOverdue,
            emiAmount: emi.amount,
            lateCharge: lateCharge,
            totalDue: emi.amount + lateCharge,
            risk: calcNPARisk(reg)
          })
        }
      })
    })

    return alerts.sort((a, b) => b.daysOverdue - a.daysOverdue)
  }, [regs])

  const groupedAlerts = useMemo(() => {
    const groups = {
      low: [],
      medium: [],
      high: [],
      critical: []
    }

    alertsData.forEach(alert => {
      groups[alert.risk].push(alert)
    })

    return groups
  }, [alertsData])

  const filteredAlerts = useMemo(() => {
    if (riskFilter === 'all') return alertsData
    return groupedAlerts[riskFilter]
  }, [alertsData, groupedAlerts, riskFilter])

  const riskColors = {
    low: '#dcfce7',
    medium: '#fef08a',
    high: '#fed7aa',
    critical: '#fecaca'
  }

  const riskBgColors = {
    low: '#f0fdf4',
    medium: '#fefce8',
    high: '#fffbeb',
    critical: '#fef2f2'
  }

  return (
    <>
      <Header />
      <div className="mc">
        <div className="shdr">
          <button className="btn-back" onClick={() => setCurrentView('home')}>← Back</button>
          <div className="stitle">Payment Alerts</div>
        </div>

        {/* Risk Filter Tabs */}
        <div className="ptabs">
          {[
            { id: 'all', label: 'All Alerts', count: alertsData.length },
            { id: 'low', label: 'Low Risk', count: groupedAlerts.low.length },
            { id: 'medium', label: 'Medium Risk', count: groupedAlerts.medium.length },
            { id: 'high', label: 'High Risk', count: groupedAlerts.high.length },
            { id: 'critical', label: 'Critical', count: groupedAlerts.critical.length }
          ].map(tab => (
            <button
              key={tab.id}
              className={`ptab ${riskFilter === tab.id ? 'ptab-a' : ''}`}
              onClick={() => setRiskFilter(tab.id)}
            >
              {tab.label} <span className="pbadge">{tab.count}</span>
            </button>
          ))}
        </div>

        {/* Alerts List */}
        <div className="alertlist">
          {filteredAlerts.length === 0 ? (
            <div className="emsg">
              <div className="emoji">✓</div>
              <div className="txt">No overdue payments</div>
            </div>
          ) : (
            filteredAlerts.map((alert, idx) => (
              <div
                key={idx}
                className="acard"
                style={{
                  borderLeft: `4px solid ${riskColors[alert.risk]}`,
                  backgroundColor: riskBgColors[alert.risk]
                }}
              >
                <div className="aheader">
                  <div className="acust">
                    <div className="aname">{alert.customerName}</div>
                    <div className="areg">{alert.regNo}</div>
                  </div>
                  <div className={`arisk arisk-${alert.risk}`}>
                    {alert.risk.toUpperCase()}
                  </div>
                </div>

                <div className="ainfo">
                  <div className="ail">
                    <span className="ailbl">EMI #{alert.emiNo}</span>
                    <span className="aidat">{new Date(alert.dueDate).toLocaleDateString('en-IN')}</span>
                  </div>
                  <div className="ail">
                    <span className="ailbl">Days Overdue</span>
                    <span className="aidat" style={{ color: '#ef4444' }}>
                      {alert.daysOverdue} days
                    </span>
                  </div>
                </div>

                <div className="adiv"></div>

                <div className="aamt">
                  <div className="aamti">
                    <div className="aalbl">EMI Amount</div>
                    <div className="aval">₹ {fmt(alert.emiAmount)}</div>
                  </div>
                  <div className="aamti">
                    <div className="aalbl">Late Charge</div>
                    <div className="aval">₹ {fmt(alert.lateCharge)}</div>
                  </div>
                  <div className="aamti">
                    <div className="aalbl" style={{ fontWeight: '600' }}>Total Due</div>
                    <div className="aval" style={{ fontWeight: '600', color: '#ef4444' }}>
                      ₹ {fmt(alert.totalDue)}
                    </div>
                  </div>
                </div>

                <div className="adiv"></div>

                <div className="aactions">
                  <button
                    className="btn-link"
                    onClick={() => {
                      setSelectedReg(regs.find(r => r.regNo === alert.regNo))
                      setCurrentView('detail')
                    }}
                  >
                    View Loan Details →
                  </button>
                  <button className="btn-outlined" onClick={() => {}}>
                    Mark Paid
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}
