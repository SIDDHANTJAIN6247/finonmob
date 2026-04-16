import React, { useState } from 'react';
import { useApp } from '../hooks/useApp';
import { normalizeText, normalizePhone, normalizeRegNo, addAuditLog, calcEMI, buildSchedule } from '../utils/helpers';

export function NewLoan() {
  const { regs, setCurrentView, saveReg, showToast, currentRole } = useApp();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    // Registration
    regNo: '',
    // Customer Details
    custName: '',
    custPhone: '',
    custAddress: '',
    // Documents
    photoBase64: '',
    dlPhotoBase64: '',
    aadharBase64: '',
    billBase64: '',
    // Vehicle Details
    vehicleMake: '',
    vehicleModel: '',
    // Guarantor Details
    guarantorName: '',
    guarantorPhone: '',
    guarantorAddress: '',
    gphotBase64: '',
    gaadharBase64: '',
    // Loan Details
    loanAmount: '',
    emiAmount: '',
    interestRate: '',
    tenure: 12,
    dueDay: 5,
    emiStartDate: '',
    latePaymentRate: 3,
    notes: '',
    status: 'active',
  });
  const [errors, setErrors] = useState({});
  const [documentPreviews, setDocumentPreviews] = useState({
    photo: null,
    dlPhoto: null,
    aadhar: null,
    bill: null,
    gphoto: null,
    gaadhar: null,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleFileChange = async (e, docType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result;
      const key = docType + 'Base64';
      setFormData(prev => ({
        ...prev,
        [key]: base64,
      }));

      const previewKey = docType.replace('Base64', '');
      setDocumentPreviews(prev => ({
        ...prev,
        [previewKey]: '✓',
      }));
    };
    reader.readAsDataURL(file);
  };

  const removeDocument = (docType) => {
    const key = docType + 'Base64';
    setFormData(prev => ({
      ...prev,
      [key]: '',
    }));
    setDocumentPreviews(prev => ({
      ...prev,
      [docType]: null,
    }));
  };

  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.regNo.trim()) newErrors.regNo = 'Registration number required';
    if (!formData.custName.trim()) newErrors.custName = 'Customer name required';
    if (!formData.custPhone.trim() || formData.custPhone.replace(/\D/g, '').length !== 10) {
      newErrors.custPhone = 'Valid 10-digit phone required';
    }
    if (!formData.vehicleMake.trim()) newErrors.vehicleMake = 'Vehicle make/brand required';
    if (!formData.vehicleModel.trim()) newErrors.vehicleModel = 'Vehicle model required';
    if (!formData.guarantorName.trim()) newErrors.guarantorName = 'Guarantor name required';
    if (!formData.guarantorPhone.trim() || formData.guarantorPhone.replace(/\D/g, '').length !== 10) {
      newErrors.guarantorPhone = 'Valid 10-digit guarantor phone required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.loanAmount || parseFloat(formData.loanAmount) <= 0) newErrors.loanAmount = 'Loan amount required';
    if (!formData.emiAmount || parseFloat(formData.emiAmount) <= 0) newErrors.emiAmount = 'EMI amount required';
    if (!formData.interestRate) newErrors.interestRate = 'Interest rate required';
    if (!formData.tenure || parseInt(formData.tenure) <= 0) newErrors.tenure = 'Tenure required';
    if (!formData.emiStartDate) newErrors.emiStartDate = 'EMI start date required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    }
  };

  const handleSubmit = () => {
    if (!validateStep2()) return;

    // Generate EMI schedule using the provided start date
    const emiSchedule = [];
    const tenure = parseInt(formData.tenure);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Parse the start date
    const startDate = new Date(formData.emiStartDate);
    const startMonth = startDate.getMonth();
    const startYear = startDate.getFullYear();

    for (let i = 0; i < tenure; i++) {
      const futureMonth = (startMonth + i + 1) % 12;
      const futureYear = startYear + Math.floor((startMonth + i + 1) / 12);
      const label = `${months[futureMonth]} ${futureYear}`;

      emiSchedule.push({
        label,
        dueDate: new Date(futureYear, futureMonth, parseInt(formData.dueDay) || 1).toISOString().split('T')[0],
        emiAmount: parseFloat(formData.emiAmount),
        amountReceived: 0,
        dateOfPayment: '',
        paid: 'Pending',
        latePaymentOn: false,
      });
    }

    // Create new loan object
    let newLoan = {
      regNo: normalizeRegNo(formData.regNo),
      custName: normalizeText(formData.custName),
      custPhone: normalizePhone(formData.custPhone),
      custAddress: normalizeText(formData.custAddress),
      vehicleMake: normalizeText(formData.vehicleMake),
      vehicleModel: normalizeText(formData.vehicleModel),
      loanAmount: parseFloat(formData.loanAmount),
      emiAmount: parseFloat(formData.emiAmount),
      interestRate: parseFloat(formData.interestRate),
      tenure: parseInt(formData.tenure),
      dueDay: parseInt(formData.dueDay),
      emiStartDate: formData.emiStartDate,
      latePaymentRate: parseFloat(formData.latePaymentRate) || 3,
      notes: formData.notes,
      status: 'active',
      emiSchedule,
      guarantorName: normalizeText(formData.guarantorName),
      guarantorPhone: normalizePhone(formData.guarantorPhone),
      guarantorAddress: normalizeText(formData.guarantorAddress),
      // Document data - stored as base64
      documents: {
        photo: formData.photoBase64 || '',
        dlPhoto: formData.dlPhotoBase64 || '',
        aadhar: formData.aadharBase64 || '',
        bill: formData.billBase64 || '',
        gphoto: formData.gphotBase64 || '',
        gaadhar: formData.gaadharBase64 || '',
      },
      auditLog: [],
      createdAt: new Date().toISOString(),
    };

    // Add audit log
    newLoan = addAuditLog(newLoan, 'Loan Created', 'New loan registration', currentRole);

    // Check for duplicate
    if (regs.find(r => r.regNo === newLoan.regNo)) {
      alert('A loan with this registration number already exists!');
      return;
    }

    // Save
    saveReg(newLoan);
    showToast('Loan registered successfully!');
    setCurrentView('oldLoans');
  };

  const handleCancel = () => {
    if (window.confirm('Discard changes?')) {
      setCurrentView('home');
    }
  };

  const calculateEMI = () => {
    const loanAmt = parseFloat(formData.loanAmount);
    const rate = parseFloat(formData.interestRate);
    const months = parseInt(formData.tenure);

    if (!loanAmt || !rate || !months) {
      alert('Please fill in Loan Amount, Interest Rate, and Tenure');
      return;
    }

    const emi = calcEMI(loanAmt, rate, months);
    setFormData(prev => ({
      ...prev,
      emiAmount: emi.toFixed(2),
    }));
    alert(`Calculated EMI: ₹${emi.toFixed(2)}`);
  };

  const DocumentUploadBox = ({ label, docType, icon }) => (
    <div className="field">
      <label>{label}</label>
      <div
        style={{
          border: '2px dashed var(--border)',
          borderRadius: '8px',
          padding: '16px',
          textAlign: 'center',
          cursor: 'pointer',
          background: documentPreviews[docType] ? 'var(--sky)' : 'transparent',
        }}
        onClick={() => document.getElementById(`upload-${docType}`).click()}
      >
        {documentPreviews[docType] ? (
          <div>
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>✓</div>
            <div style={{ color: 'var(--green)', fontWeight: '600', fontSize: '14px' }}>
              Document uploaded
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeDocument(docType);
              }}
              style={{
                marginTop: '8px',
                padding: '6px 12px',
                background: 'var(--red)',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '600',
              }}
            >
              ✕ Remove
            </button>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '28px', marginBottom: '8px' }}>{icon}</div>
            <div style={{ color: 'var(--accent)', fontWeight: '600', marginBottom: '4px' }}>
              Click to upload
            </div>
            <div style={{ color: 'var(--gray)', fontSize: '12px' }}>
              JPG, PNG, or PDF
            </div>
          </div>
        )}
        <input
          id={`upload-${docType}`}
          type="file"
          accept="image/*,.pdf"
          onChange={(e) => handleFileChange(e, docType)}
          style={{ display: 'none' }}
        />
      </div>
    </div>
  );

  const SectionHeader = ({ children }) => (
    <div style={{
      fontSize: '11px',
      fontWeight: '700',
      color: 'var(--accent)',
      marginTop: '16px',
      marginBottom: '12px',
      textTransform: 'uppercase',
      borderBottom: '1.5px solid var(--border)',
      paddingBottom: '8px',
      gridColumn: '1/-1',
    }}>
      {children}
    </div>
  );

  return (
    <div className="mc">
      <button className="btn-back" onClick={() => setCurrentView('home')} style={{ marginBottom: '16px' }}>
        ← Back
      </button>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '28px' }}>
        <h2 className="stitle">New Loan Registration</h2>
      </div>

      {/* Stepper */}
      <div className="stepper" style={{ marginBottom: '32px' }}>
        <div className={`step st-${step >= 1 ? 'a' : 'i'}`}>
          <div className="step-c">1</div>
          <div className="step-l">Details & Papers</div>
        </div>
        <div className="sline" style={{ background: step >= 2 ? 'var(--green)' : 'var(--border)' }}></div>
        <div className={`step st-${step >= 2 ? 'a' : 'i'}`}>
          <div className="step-c">2</div>
          <div className="step-l">Loan Details</div>
        </div>
      </div>

      <div className="fcard">
        {step === 1 ? (
          <div className="fgrid">
            <div style={{ gridColumn: '1/-1' }}>
              <h3 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>Step 1: Customer Information & Documents</h3>
            </div>

            {/* REGISTRATION */}
            <SectionHeader>Registration</SectionHeader>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Registration Number</label>
              <input
                name="regNo"
                value={formData.regNo}
                onChange={handleChange}
                placeholder="e.g., TG09G6247"
              />
              {errors.regNo && <div className="err-msg">{errors.regNo}</div>}
            </div>

            {/* CUSTOMER DETAILS */}
            <SectionHeader>Customer Details</SectionHeader>
            <div className="field">
              <label>Customer Name</label>
              <input
                name="custName"
                value={formData.custName}
                onChange={handleChange}
                placeholder="Full name"
              />
              {errors.custName && <div className="err-msg">{errors.custName}</div>}
            </div>

            <div className="field">
              <label>Phone Number</label>
              <input
                name="custPhone"
                value={formData.custPhone}
                onChange={handleChange}
                placeholder="10-digit mobile number"
                maxLength="10"
              />
              {errors.custPhone && <div className="err-msg">{errors.custPhone}</div>}
            </div>

            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Address</label>
              <input
                name="custAddress"
                type="text"
                value={formData.custAddress}
                onChange={handleChange}
                placeholder="Enter full address"
              />
            </div>

            {/* CUSTOMER DOCUMENTS */}
            <SectionHeader>Customer Documents</SectionHeader>
            <DocumentUploadBox label="Customer Photo" docType="photo" icon="📷" />
            <DocumentUploadBox label="Driving Licence" docType="dlPhoto" icon="🪪" />
            <div style={{ gridColumn: '1/-1' }}>
              <DocumentUploadBox label="Aadhaar Card" docType="aadhar" icon="🪪" />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <DocumentUploadBox label="Electricity / Gas Bill" docType="bill" icon="🧾" />
            </div>

            {/* VEHICLE DETAILS */}
            <SectionHeader>Vehicle Details</SectionHeader>
            <div className="field">
              <label>Make / Brand</label>
              <input
                name="vehicleMake"
                value={formData.vehicleMake}
                onChange={handleChange}
                placeholder="e.g., MARUTI"
              />
              {errors.vehicleMake && <div className="err-msg">{errors.vehicleMake}</div>}
            </div>

            <div className="field">
              <label>Model</label>
              <input
                name="vehicleModel"
                value={formData.vehicleModel}
                onChange={handleChange}
                placeholder="e.g., Swift"
              />
              {errors.vehicleModel && <div className="err-msg">{errors.vehicleModel}</div>}
            </div>

            {/* GUARANTOR DETAILS */}
            <SectionHeader>Guarantor Details</SectionHeader>
            <div className="field">
              <label>Guarantor Name</label>
              <input
                name="guarantorName"
                value={formData.guarantorName}
                onChange={handleChange}
                placeholder="Full name"
              />
              {errors.guarantorName && <div className="err-msg">{errors.guarantorName}</div>}
            </div>

            <div className="field">
              <label>Guarantor Phone</label>
              <input
                name="guarantorPhone"
                value={formData.guarantorPhone}
                onChange={handleChange}
                placeholder="10-digit mobile number"
                maxLength="10"
              />
              {errors.guarantorPhone && <div className="err-msg">{errors.guarantorPhone}</div>}
            </div>

            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Guarantor Address</label>
              <textarea
                name="guarantorAddress"
                value={formData.guarantorAddress}
                onChange={handleChange}
                placeholder="Guarantor address"
                style={{ minHeight: '80px' }}
              />
            </div>

            {/* GUARANTOR DOCUMENTS */}
            <SectionHeader>Guarantor Documents</SectionHeader>
            <DocumentUploadBox label="Guarantor Photo" docType="gphoto" icon="👤" />
            <div style={{ gridColumn: '1/-1' }}>
              <DocumentUploadBox label="Guarantor Aadhaar Card" docType="gaadhar" icon="🪪" />
            </div>

            {/* ACTIONS */}
            <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '22px' }}>
              <button className="btn-sec" onClick={handleCancel}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleNext}>
                Next →
              </button>
            </div>
          </div>
        ) : (
          <div className="fgrid">
            <div style={{ gridColumn: '1/-1' }}>
              <h3 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>Step 2: Loan Configuration</h3>
            </div>

            <div className="field">
              <label>Loan Amount (₹)</label>
              <input
                name="loanAmount"
                type="number"
                value={formData.loanAmount}
                onChange={handleChange}
                placeholder="0"
              />
              {errors.loanAmount && <div className="err-msg">{errors.loanAmount}</div>}
            </div>

            <div className="field">
              <label>EMI Amount (₹)</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <input
                  name="emiAmount"
                  type="number"
                  value={formData.emiAmount}
                  onChange={handleChange}
                  placeholder="0"
                  style={{ flex: 1 }}
                />
                <button
                  className="btn-sub"
                  onClick={calculateEMI}
                  style={{ fontSize: '13px', padding: '8px 12px', whiteSpace: 'nowrap', marginTop: '0' }}
                  title="Calculate EMI from Loan Amount, Interest Rate, and Tenure"
                >
                  🧮 Calculate
                </button>
              </div>
              {errors.emiAmount && <div className="err-msg">{errors.emiAmount}</div>}
            </div>

            <div className="field">
              <label>Interest Rate (% p.a.)</label>
              <input
                name="interestRate"
                type="number"
                step="0.1"
                value={formData.interestRate}
                onChange={handleChange}
                placeholder="0"
              />
              {errors.interestRate && <div className="err-msg">{errors.interestRate}</div>}
            </div>

            <div className="field">
              <label>Tenure (months)</label>
              <input
                name="tenure"
                type="number"
                value={formData.tenure}
                onChange={handleChange}
              />
              {errors.tenure && <div className="err-msg">{errors.tenure}</div>}
            </div>

            <div className="field">
              <label>EMI Due Day of Month</label>
              <input
                name="dueDay"
                type="number"
                min="1"
                max="31"
                value={formData.dueDay}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label>EMI Start Date *</label>
              <input
                name="emiStartDate"
                type="date"
                value={formData.emiStartDate}
                onChange={handleChange}
              />
              {errors.emiStartDate && <div className="err-msg">{errors.emiStartDate}</div>}
            </div>

            <div className="field">
              <label>Late Payment Charge (% per month)</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  name="latePaymentRate"
                  type="number"
                  step="0.1"
                  value={formData.latePaymentRate}
                  onChange={handleChange}
                  placeholder="Default 3%"
                  style={{ flex: 1 }}
                />
                <span style={{ color: 'var(--gray)', fontSize: '12px', whiteSpace: 'nowrap' }}>Default 3%</span>
              </div>
            </div>

            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Notes / Remarks</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Any additional information..."
                style={{ minHeight: '80px', fontFamily: 'inherit', borderRadius: '8px', border: '1.5px solid var(--border)', padding: '12px' }}
              />
            </div>

            <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '22px' }}>
              <button className="btn-sec" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button className="btn-sec" onClick={handleCancel}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleSubmit}>
                Create Loan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
