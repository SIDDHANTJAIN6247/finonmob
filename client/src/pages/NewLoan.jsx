import React, { useState, useCallback } from 'react'
import { useApp } from '../hooks/useApp'
import Header from '../components/Header'
import {
  normalizeText,
  normalizePhone,
  normalizeRegNo,
  buildSchedule,
  calcEMI,
  addAuditLog,
  addOrUpdateReg
} from '../lib/functions'

export default function NewLoan() {
  const { regs, saveReg, setCurrentView, showToast, currentRole } = useApp()
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    regNo: '',
    customerName: '',
    phone: '',
    address: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleReg: '',
    loanAmount: '',
    emiAmount: '',
    interestRate: '',
    tenure: '12',
    dueDay: '5',
    status: 'active'
  })
  const [errors, setErrors] = useState({})

  const handleInputChange = useCallback((field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    // Clear error for this field
    setErrors(prev => ({
      ...prev,
      [field]: ''
    }))
  }, [])

  const validateStep1 = () => {
    const newErrors = {}
    if (!formData.regNo.trim()) newErrors.regNo = 'Registration number required'
    if (!formData.customerName.trim()) newErrors.customerName = 'Customer name required'
    if (!formData.phone.trim()) newErrors.phone = 'Phone required'
    if (formData.phone.replace(/\D/g, '').length !== 10) newErrors.phone = 'Phone must be 10 digits'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep2 = () => {
    const newErrors = {}
    if (!formData.loanAmount || parseFloat(formData.loanAmount) <= 0) newErrors.loanAmount = 'Loan amount must be > 0'
    if (!formData.emiAmount || parseFloat(formData.emiAmount) <= 0) newErrors.emiAmount = 'EMI amount must be > 0'
    if (!formData.interestRate || parseFloat(formData.interestRate) < 0) newErrors.interestRate = 'Interest rate required'
    if (!formData.tenure || parseInt(formData.tenure) <= 0) newErrors.tenure = 'Tenure must be > 0'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2)
    }
  }

  const handleSubmit = async () => {
    if (!validateStep2()) return

    // Check for duplicate
    const exists = regs.find(r => normalizeRegNo(r.regNo) === normalizeRegNo(formData.regNo))
    if (exists) {
      showToast('❌ This registration number already exists')
      return
    }

    // Create new loan
    const newLoan = {
      regNo: normalizeRegNo(formData.regNo),
      customerName: normalizeText(formData.customerName),
      phone: normalizePhone(formData.phone),
      address: formData.address,
      vehicleMake: formData.vehicleMake,
      vehicleModel: formData.vehicleModel,
      vehicleReg: formData.vehicleReg,
      loanAmount: parseFloat(formData.loanAmount),
      emiAmount: parseFloat(formData.emiAmount),
      interestRate: parseFloat(formData.interestRate),
      tenure: parseInt(formData.tenure),
      dueDay: parseInt(formData.dueDay),
      status: formData.status,
      emiSchedule: buildSchedule(new Date(), parseInt(formData.tenure), formData.emiAmount),
      auditLog: [],
      createdAt: new Date().toISOString()
    }

    // Add audit log
    addAuditLog(newLoan, 'create', 'New loan registered', currentRole)

    // Save
    saveReg(newLoan)
    showToast('✅ Loan registered successfully')
    setCurrentView('loans')
  }

  return (
    <>
      <Header />
      <div className="mc">
        <div className="shdr">
          <button className="btn-back" onClick={() => setCurrentView('home')}>← Back</button>
          <div className="stitle">New Registration</div>
        </div>

        {/* Stepper */}
        <div className="stepper">
          <div className={`step st-${step >= 1 ? 'a' : 'i'}`}>
            <div className="step-c">1</div>
            <div className="step-l">Customer Details</div>
          </div>
          <div className={`sline ${step >= 2 ? 'sline-d' : ''}`}></div>
          <div className={`step st-${step >= 2 ? 'a' : 'i'}`}>
            <div className="step-c">2</div>
            <div className="step-l">Loan Info</div>
          </div>
        </div>

        {/* Form */}
        <div className="fcard">
          {step === 1 ? (
            <>
              <div className="fgrid">
                <div className="field">
                  <label>Registration No *</label>
                  <input
                    type="text"
                    value={formData.regNo}
                    onChange={(e) => handleInputChange('regNo', e.target.value)}
                    placeholder="e.g., AF-2024-001"
                    className={errors.regNo ? 'field-err' : ''}
                  />
                  {errors.regNo && <div className="err-msg">{errors.regNo}</div>}
                </div>

                <div className="field">
                  <label>Customer Name *</label>
                  <input
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => handleInputChange('customerName', e.target.value)}
                    className={errors.customerName ? 'field-err' : ''}
                  />
                  {errors.customerName && <div className="err-msg">{errors.customerName}</div>}
                </div>

                <div className="field">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    placeholder="10-digit phone number"
                    className={errors.phone ? 'field-err' : ''}
                  />
                  {errors.phone && <div className="err-msg">{errors.phone}</div>}
                </div>

                <div className="field">
                  <label>Address</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="Enter full address"
                  />
                </div>

                <div className="field">
                  <label>Vehicle Make</label>
                  <input
                    type="text"
                    value={formData.vehicleMake}
                    onChange={(e) => handleInputChange('vehicleMake', e.target.value)}
                    placeholder="e.g., Maruti"
                  />
                </div>

                <div className="field">
                  <label>Vehicle Model</label>
                  <input
                    type="text"
                    value={formData.vehicleModel}
                    onChange={(e) => handleInputChange('vehicleModel', e.target.value)}
                    placeholder="e.g., Swift"
                  />
                </div>
              </div>

              <div className="factions">
                <button className="btn-primary" onClick={handleNext}>
                  Next →
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="fgrid">
                <div className="field">
                  <label>Loan Amount *</label>
                  <input
                    type="number"
                    value={formData.loanAmount}
                    onChange={(e) => handleInputChange('loanAmount', e.target.value)}
                    className={errors.loanAmount ? 'field-err' : ''}
                  />
                  {errors.loanAmount && <div className="err-msg">{errors.loanAmount}</div>}
                </div>

                <div className="field">
                  <label>EMI Amount *</label>
                  <input
                    type="number"
                    value={formData.emiAmount}
                    onChange={(e) => handleInputChange('emiAmount', e.target.value)}
                    className={errors.emiAmount ? 'field-err' : ''}
                  />
                  {errors.emiAmount && <div className="err-msg">{errors.emiAmount}</div>}
                </div>

                <div className="field">
                  <label>Interest Rate (%) *</label>
                  <input
                    type="number"
                    value={formData.interestRate}
                    onChange={(e) => handleInputChange('interestRate', e.target.value)}
                    className={errors.interestRate ? 'field-err' : ''}
                  />
                  {errors.interestRate && <div className="err-msg">{errors.interestRate}</div>}
                </div>

                <div className="field">
                  <label>Tenure (months) *</label>
                  <input
                    type="number"
                    value={formData.tenure}
                    onChange={(e) => handleInputChange('tenure', e.target.value)}
                    className={errors.tenure ? 'field-err' : ''}
                  />
                  {errors.tenure && <div className="err-msg">{errors.tenure}</div>}
                </div>

                <div className="field">
                  <label>Due Day</label>
                  <input
                    type="number"
                    value={formData.dueDay}
                    onChange={(e) => handleInputChange('dueDay', e.target.value)}
                    min="1"
                    max="31"
                  />
                </div>
              </div>

              <div className="factions">
                <button className="btn-sec" onClick={() => setStep(1)}>
                  ← Back
                </button>
                <button className="btn-primary" onClick={handleSubmit}>
                  Register Loan
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
