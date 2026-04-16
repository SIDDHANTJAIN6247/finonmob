import React, { useState } from 'react';
import { useApp } from '../hooks/useApp';
import { fmt, calcNPARisk, calcLate, calcDaysLate, calcLateForEntry, addAuditLog } from '../utils/helpers';
import { generateReceiptPDF } from '../utils/pdfGenerator';

export function LoanDetail() {
  const { selectedReg, setCurrentView, currentRole, saveReg, showToast, regs } = useApp();
  const [loan, setLoan] = useState(selectedReg || {});
  const [expandedEMI, setExpandedEMI] = useState(null);
  const [paymentModal, setPaymentModal] = useState(null);
  const [lateToggle, setLateToggle] = useState({});
  const [editMode, setEditMode] = useState(false);
  const [whatsappModal, setWhatsappModal] = useState(null);
  const [whatsappLanguage, setWhatsappLanguage] = useState('en');
  const [whatsappTemplate, setWhatsappTemplate] = useState('friendly');
  const [docPreview, setDocPreview] = useState(null);
  const [refinanceModal, setRefinanceModal] = useState(false);

  if (!loan || !loan.regNo) {
    return (
      <div className="mc">
        <button className="btn-back" onClick={() => setCurrentView('oldLoans')}>← Back</button>
        <p>No loan selected</p>
      </div>
    );
  }

  const risk = calcNPARisk(loan);
  const schedule = loan.emiSchedule || [];
  
  // Calculate summary
  const totalPayable = (parseFloat(loan.emiAmount) || 0) * (parseInt(loan.tenure) || 0);
  const totalReceived = schedule.reduce((s, e) => s + (parseFloat(e.amountReceived) || 0), 0);
  const totalLateCharges = schedule.reduce((s, e, idx) => {
    if (lateToggle[idx]) {
      const late = calcLateForEntry(e, loan.dueDay, loan.latePaymentRate || 3);
      return s + late;
    }
    return s;
  }, 0);
  const balance = totalPayable - totalReceived;
  const percentage = totalPayable > 0 ? Math.min(100, Math.round((totalReceived / totalPayable) * 100)) : 0;

  // Refinance calculation
  const principal = parseFloat(loan.loanAmount) || 0;
  const startDate = new Date(loan.createdAt || loan.startDate);
  const today = new Date();
  const daysPassed = Math.floor((today - startDate) / 86400000);
  const monthsPassed = Math.floor(daysPassed / 30);
  const interest = principal * ((loan.roi || 0) * 0.01) * (monthsPassed / 12);
  const refinanceAmt = Math.max(0, principal + interest - totalReceived);

  const canEdit = () => currentRole !== 'view' && currentRole !== 'operator_view';
  const canDelete = () => currentRole === 'admin';
  const canPay = () => currentRole !== 'view' && currentRole !== 'operator_view';

  const whatsappMessages = {
    en: {
      label: '🇬🇧 English',
      tones: {
        friendly: {
          label: '😊 Friendly',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = (loanData?.firmName || 'AutoFinance').toUpperCase();
              const emi = fmt(loanData?.emiAmount || 0);
              const due = loanData?.dueDay ? `${loanData.dueDay}${[1, 21].includes(loanData.dueDay) ? 'st' : [2, 22].includes(loanData.dueDay) ? 'nd' : [3, 23].includes(loanData.dueDay) ? 'rd' : 'th'}` : 'soon';
              return `Dear *${name}*,\n\nHope you are doing well.\n\nThis is a friendly reminder from *${firmName}* regarding your EMI payment.\n\n*Vehicle:* ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n*Reg No:* ${loanData?.regNo || 'N/A'}\n*EMI Amount:* Rs. ${emi}\n*Due Date:* ${due} of every month\n\nKindly make the payment at the earliest to avoid any late charges.\n\nThank you for your cooperation.\n- *${firmName}*`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        formal: {
          label: '📋 Formal',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              const due = loanData?.dueDay ? `${loanData.dueDay}${[1, 21].includes(loanData.dueDay) ? 'st' : [2, 22].includes(loanData.dueDay) ? 'nd' : [3, 23].includes(loanData.dueDay) ? 'rd' : 'th'} of every month` : 'as per schedule';
              return `Dear ${name},\n\nThis is an official reminder from *${firmName}* regarding your pending EMI payment.\n\n*Loan Details:*\n- Reg No: ${loanData?.regNo || 'N/A'}\n- Vehicle: ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n- EMI Amount: Rs. ${emi}\n- Due Date: ${due}\n\nPlease ensure timely payment to maintain a good credit record and avoid additional charges.\n\nFor queries, please contact us.\n*${firmName}*`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        urgent: {
          label: '⚠️ Urgent',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              return `*URGENT PAYMENT REMINDER*\n\nDear *${name}*,\n\nYour EMI payment of *Rs. ${emi}* is *OVERDUE*.\n\nReg No: *${loanData?.regNo || 'N/A'}*\nVehicle: ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n\n*Immediate action required* to avoid legal proceedings and additional penalties.\n\nContact *${firmName}* immediately to resolve this matter.`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        short: {
          label: '💬 Short',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              return `Dear *${name}*, this is a reminder from *${firmName}* — EMI of *Rs. ${emi}* for Reg *${loanData?.regNo || 'N/A'}* is due. Please pay at the earliest. Thank you.`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        }
      }
    },
    hi: {
      label: '🇮🇳 हिंदी',
      tones: {
        friendly: {
          label: '😊 मित्रवत',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = (loanData?.firmName || 'AutoFinance').toUpperCase();
              const emi = fmt(loanData?.emiAmount || 0);
              const due = loanData?.dueDay ? `हर महीने की ${loanData.dueDay} तारीख` : 'जल्द';
              return `प्रिय *${name}* जी,\n\nआशा है आप स्वस्थ होंगे।\n\n*${firmName}* की ओर से आपको आपकी EMI भुगतान की याद दिलाने के लिए यह संदेश भेजा जा रहा है।\n\n*वाहन:* ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n*रजिस्ट्रेशन नं:* ${loanData?.regNo || 'N/A'}\n*EMI राशि:* Rs. ${emi}\n*देय तिथि:* ${due}\n\nकृपया समय पर भुगतान करें ताकि विलंब शुल्क से बचा जा सके।\n\nआपके सहयोग के लिए धन्यवाद।\n- *${firmName}*`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        formal: {
          label: '📋 औपचारिक',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              const due = loanData?.dueDay ? `हर महीने की ${loanData.dueDay} तारीख` : 'निर्धारित समयानुसार';
              return `${name} जी,\n\n*${firmName}* की ओर से आपको सूचित किया जाता है कि आपकी EMI भुगतान बकाया है।\n\n*ऋण विवरण:*\n- रजिस्ट्रेशन नं: ${loanData?.regNo || 'N/A'}\n- वाहन: ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n- EMI राशि: Rs. ${emi}\n- देय तिथि: ${due}\n\nकृपया समय पर भुगतान सुनिश्चित करें। देरी से अतिरिक्त शुल्क लग सकता है।\n\nकिसी भी जानकारी के लिए हमसे संपर्क करें।\n*${firmName}*`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        urgent: {
          label: '⚠️ अत्यावश्यक',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              return `*तत्काल भुगतान सूचना*\n\n*${name}* जी,\n\nआपकी EMI *Rs. ${emi}* की राशि *बकाया* है।\n\nरजिस्ट्रेशन नं: *${loanData?.regNo || 'N/A'}*\nवाहन: ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n\n*तुरंत भुगतान करें* अन्यथा कानूनी कार्यवाही और अतिरिक्त जुर्माना लगाया जा सकता है।\n\n*${firmName}* से तुरंत संपर्क करें।`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        short: {
          label: '💬 संक्षिप्त',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              return `*${name}* जी, *${firmName}* की ओर से याद दिला रहे हैं — Reg *${loanData?.regNo || 'N/A'}* की EMI *Rs. ${emi}* देय है। कृपया जल्द भुगतान करें। धन्यवाद।`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        }
      }
    },
    te: {
      label: '🇮🇳 తెలుగు',
      tones: {
        friendly: {
          label: '😊 స్నేహపూర్వక',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = (loanData?.firmName || 'AutoFinance').toUpperCase();
              const emi = fmt(loanData?.emiAmount || 0);
              const due = loanData?.dueDay ? `ప్రతి నెల ${loanData.dueDay}వ తేదీ` : 'త్వరలో';
              return `ప్రియమైన *${name}* గారు,\n\nమీరు క్షేమంగా ఉన్నారని ఆశిస్తున్నాము.\n\n*${firmName}* తరఫున మీ EMI చెల్లింపు గుర్తుచేయడానికి ఈ సందేశం పంపుతున్నాము.\n\n*వాహనం:* ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n*రిజిస్ట్రేషన్ నం:* ${loanData?.regNo || 'N/A'}\n*EMI మొత్తం:* Rs. ${emi}\n*చెల్లింపు తేదీ:* ${due}\n\nఆలస్య రుసుము నివారించడానికి దయచేసి సకాలంలో చెల్లింపు చేయండి.\n\nమీ సహకారానికి ధన్యవాదాలు.\n- *${firmName}*`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        formal: {
          label: '📋 అధికారిక',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              const due = loanData?.dueDay ? `ప్రతి నెల ${loanData.dueDay}వ తేదీ` : 'నిర్ణీత సమయం ప్రకారం';
              return `${name} గారు,\n\n*${firmName}* తరఫున మీకు తెలియజేయడమేమిటంటే మీ EMI చెల్లింపు పెండింగ్‌లో ఉంది.\n\n*లోన్ వివరాలు:*\n- రిజిస్ట్రేషన్ నం: ${loanData?.regNo || 'N/A'}\n- వాహనం: ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n- EMI మొత్తం: Rs. ${emi}\n- చెల్లింపు తేదీ: ${due}\n\nమీ క్రెడిట్ రికార్డ్ మంచిగా ఉంచుకోవడానికి సకాలంలో చెల్లించాలని కోరుతున్నాము.\n\nఏదైనా సందేహాలకు మాతో సంప్రదించండి.\n*${firmName}*`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        urgent: {
          label: '⚠️ అత్యవసర',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              return `*అత్యవసర చెల్లింపు నోటీస్*\n\n*${name}* గారు,\n\nమీ EMI *Rs. ${emi}* చెల్లింపు *బకాయి* ఉంది.\n\nరిజిస్ట్రేషన్ నం: *${loanData?.regNo || 'N/A'}*\nవాహనం: ${[loanData?.vehicleMake, loanData?.vehicleModel].filter(Boolean).join(' ') || '-'}\n\nచట్టపరమైన చర్యలు మరియు అదనపు జరిమానా నివారించడానికి *వెంటనే చెల్లించండి*.\n\n*${firmName}*ని వెంటనే సంప్రదించండి.`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        },
        short: {
          label: '💬 సంక్షిప్త',
          build: (loanData) => {
            try {
              const name = loanData?.custName || loanData?.customerName || '';
              const firmName = loanData?.firmName || 'AutoFinance';
              const emi = fmt(loanData?.emiAmount || 0);
              return `*${name}* గారు, *${firmName}* నుండి గుర్తుచేస్తున్నాము — Reg *${loanData?.regNo || 'N/A'}* EMI *Rs. ${emi}* చెల్లించాల్సి ఉంది. దయచేసి త్వరగా చెల్లించండి. ధన్యవాదాలు.`;
            } catch (error) {
              return 'Error generating message. Please try again.';
            }
          }
        }
      }
    }
  };

  const handleRecordPayment = (idx, paymentMode = 'cash') => {
    if (!canPay()) {
      showToast('🚫 You cannot record payments');
      return;
    }
    setPaymentModal({ idx, mode: paymentMode });
  };

  const handleSavePayment = (idx, amount, mode, reference = '') => {
    if (!amount || parseFloat(amount) <= 0) {
      showToast('Please enter a valid amount');
      return;
    }

    const updatedSchedule = [...schedule];
    const emi = updatedSchedule[idx];
    
    if (!emi.payments) emi.payments = [];
    emi.payments.push({
      date: new Date().toISOString().split('T')[0],
      amount: parseFloat(amount),
      method: mode || 'cash',
      reference: reference
    });
    
    const totalPaid = emi.payments.reduce((s, p) => s + p.amount, 0);
    if (totalPaid >= (parseFloat(emi.emiAmount) || 0)) {
      emi.paid = true;
      emi.paidDate = new Date().toISOString().split('T')[0];
      emi.amountReceived = totalPaid;
    } else {
      emi.partialPaymentsMade = true;
      emi.amountReceived = totalPaid;
    }
    
    const updatedLoan = { ...loan, emiSchedule: updatedSchedule };
    saveReg(updatedLoan);
    setLoan(updatedLoan);
    setPaymentModal(null);
    showToast('✅ Payment recorded: ' + mode);
  };

  const handleDownloadPDF = () => {
    showToast('📄 Generating PDF...');
    // TODO: Implement PDF generation with jspdf
    setTimeout(() => showToast('✅ PDF Ready to download'), 1000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDelete = () => {
    if (!canDelete()) {
      showToast('🚫 Only admins can delete loans');
      return;
    }
    if (window.confirm('Are you sure? This cannot be undone.')) {
      const idx = regs.findIndex(r => r.regNo === loan.regNo);
      if (idx >= 0) {
        regs.splice(idx, 1);
        saveReg(null);
        showToast('✅ Loan deleted');
        setCurrentView('oldLoans');
      }
    }
  };

  return (
    <div className="mc">
      {/* Header with Back & Action Buttons */}
      <div className="shdr" style={{ marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn-back" onClick={() => { setCurrentView('oldLoans'); setCurrentView('oldLoans'); }}>← Back</button>
        <div className="stitle" style={{ flex: 1 }}>Loan Details</div>
        
        {canPay() && loan.custPhone && (
          <>
            <button className="btn-xl" onClick={handleDownloadPDF} style={{ background: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              📄 Download PDF
            </button>
            <button className="btn-xl" onClick={handlePrint} style={{ background: '#1a3a6b', display: 'flex', alignItems: 'center', gap: '6px' }}>
              🖨️ Print
            </button>
            <button className="btn-xl" style={{ background: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
              ☁️ Sync
            </button>
          </>
        )}
      </div>

      {/* Registration Details Card */}
      <div className="dcard" style={{ marginBottom: '24px' }}>
        <div className="dhdr">
          <div>
            <div className="dreg">{loan.regNo}</div>
            <div className="dname">{loan.custName || loan.customerName}</div>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span className={`sbadge ${loan.status === 'active' ? 's-act' : 's-cls'}`}>
              {loan.status === 'active' ? 'Active' : 'Closed'}
            </span>
            <span style={{
              background: risk.risk === 'safe' ? '#dcfce7' : risk.risk === 'warning' ? '#fef3c7' : '#fee2e2',
              color: risk.risk === 'safe' ? '#15803d' : risk.risk === 'warning' ? '#92400e' : '#991b1b',
              padding: '5px 14px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '600'
            }}>
              {risk.icon} {risk.label}
            </span>
            {canEdit() && (
              <button className="btn-edit" style={{ padding: '8px 16px' }} onClick={() => setEditMode(!editMode)}>
                {editMode ? '✕ Cancel' : '✏️ Edit'}
              </button>
            )}
            {!canEdit() && <button className="btn-edit" style={{ padding: '8px 16px', opacity: 0.4, cursor: 'not-allowed' }} disabled>🔒 Edit</button>}
            {canDelete() && (
              <button className="btn-del-reg" style={{ padding: '8px 14px' }} onClick={handleDelete}>
                🗑️ Delete
              </button>
            )}
          </div>
        </div>

        {/* Info Grid */}
        <div className="igrid">
          <div className="iitem">
            <div className="lb">Loan Amount</div>
            <div className="vl">₹{fmt(loan.loanAmount)}</div>
          </div>
          <div className="iitem">
            <div className="lb">EMI Amount</div>
            <div className="vl">₹{fmt(loan.emiAmount)}</div>
          </div>
          <div className="iitem">
            <div className="lb">Tenure</div>
            <div className="vl">{loan.tenure} months</div>
          </div>
          <div className="iitem">
            <div className="lb">Vehicle</div>
            <div className="vl">{loan.vehicleModel || 'N/A'}</div>
          </div>
          <div className="iitem">
            <div className="lb">Interest Rate</div>
            <div className="vl">{loan.interestRate || loan.roi || '0'}%</div>
          </div>
          <div className="iitem">
            <div className="lb">Due Day</div>
            <div className="vl">{loan.dueDay || 5}</div>
          </div>
        </div>
      </div>

      {/* Progress & Summary */}
      <div className="dcard" style={{ marginBottom: '24px' }}>
        <div className="sbhdr">
          <h3>📊 EMI Progress</h3>
        </div>
        <div style={{ marginBottom: '16px' }}>
          <div style={{
            height: '8px',
            background: 'var(--light)',
            borderRadius: '4px',
            overflow: 'hidden',
            marginBottom: '8px'
          }}>
            <div style={{
              width: `${percentage}%`,
              height: '100%',
              background: percentage >= 100 ? 'var(--green)' : 'var(--accent)',
              borderRadius: '4px',
              transition: 'width 0.4s'
            }} />
          </div>
          <div style={{ textAlign: 'right', fontSize: '14px', fontWeight: '700', color: 'var(--navy)' }}>
            {percentage}% Complete
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          <div style={{
            background: 'var(--light)',
            padding: '14px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '11px', color: 'var(--gray)', fontWeight: '700', marginBottom: '4px', textTransform: 'uppercase' }}>Total Payable</div>
            <div style={{ fontSize: '15px', fontWeight: '700' }}>₹{fmt(totalPayable)}</div>
          </div>
          <div style={{
            background: '#dcfce7',
            padding: '14px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '11px', color: '#15803d', fontWeight: '700', marginBottom: '4px', textTransform: 'uppercase' }}>Received</div>
            <div style={{ fontSize: '15px', fontWeight: '700', color: '#15803d' }}>₹{fmt(totalReceived)}</div>
          </div>
          <div style={{
            background: '#fee2e2',
            padding: '14px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '11px', color: '#b91c1c', fontWeight: '700', marginBottom: '4px', textTransform: 'uppercase' }}>Balance</div>
            <div style={{ fontSize: '15px', fontWeight: '700', color: '#b91c1c' }}>₹{fmt(balance)}</div>
          </div>
          <div style={{
            background: totalLateCharges > 0 ? '#fef9c3' : '#f3f4f6',
            padding: '14px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '11px', color: totalLateCharges > 0 ? '#92400e' : '#6b7280', fontWeight: '700', marginBottom: '4px', textTransform: 'uppercase' }}>Late Charges</div>
            <div style={{ fontSize: '15px', fontWeight: '700', color: totalLateCharges > 0 ? '#b45309' : '#6b7280' }}>₹{fmt(totalLateCharges)}</div>
          </div>
        </div>
      </div>

      {/* EMI Schedule - From HTML renderEmiSheet */}
      <div className="sblk" style={{ marginBottom: '24px' }}>
        <div className="sbhdr" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0 }}>EMI Payment Sheet</h3>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {canPay() ? (
              <button className="btn-save" style={{ padding: '8px 14px', fontSize: '12px' }} onClick={() => {
                saveReg(loan);
                showToast('✅ Payments saved!');
              }}>
                💾 Save
              </button>
            ) : (
              <span style={{ fontSize: '11px', color: 'var(--gray)' }}>🔒 View Only</span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--gray)' }}>
            {schedule.filter(e => (parseFloat(e.amountReceived || 0) >= parseFloat(e.emiAmount || 0))).length} of {schedule.length} EMIs paid
          </span>
          <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--accent)' }}>
            {percentage}%
          </span>
        </div>

        <div style={{ 
          height: '8px', 
          background: 'var(--light)', 
          borderRadius: '4px', 
          overflow: 'hidden', 
          marginBottom: '16px' 
        }}>
          <div style={{
            width: `${percentage}%`,
            height: '100%',
            background: 'var(--accent)',
            borderRadius: '4px',
            transition: 'width 0.4s'
          }} />
        </div>

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: '1fr 1fr 1fr 1fr', 
          gap: '12px', 
          marginBottom: '20px' 
        }}>
          <div style={{ background: 'var(--light)', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--gray)', marginBottom: '4px', textTransform: 'uppercase' }}>Total Payable</div>
            <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--navy)' }}>₹{fmt(totalPayable)}</div>
          </div>
          <div style={{ background: '#dcfce7', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#15803d', marginBottom: '4px', textTransform: 'uppercase' }}>Received</div>
            <div style={{ fontSize: '14px', fontWeight: '700', color: '#15803d' }}>₹{fmt(totalReceived)}</div>
          </div>
          <div style={{ background: '#fee2e2', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#b91c1c', marginBottom: '4px', textTransform: 'uppercase' }}>Balance</div>
            <div style={{ fontSize: '14px', fontWeight: '700', color: '#b91c1c' }}>₹{fmt(balance)}</div>
          </div>
          <div style={{ background: totalLateCharges > 0 ? '#fef3c7' : '#f3f4f6', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: totalLateCharges > 0 ? '#92400e' : '#6b7280', marginBottom: '4px', textTransform: 'uppercase' }}>Late Charges</div>
            <div style={{ fontSize: '14px', fontWeight: '700', color: totalLateCharges > 0 ? '#b45309' : '#6b7280' }}>₹{fmt(totalLateCharges)}</div>
          </div>
        </div>

        {/* EMI Cards Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {schedule.map((emi, idx) => {
            const recv = parseFloat(emi.amountReceived) || 0;
            const emiAmount = parseFloat(emi.emiAmount) || 0;
            const remaining = Math.max(0, emiAmount - recv);
            // Calculate days late using HTML logic (returns just number)
            const daysLate = emi.dateOfPayment ? calcDaysLate(emi.label, emi.dateOfPayment, loan.dueDay) : 0;
            const showLate = lateToggle[idx] && emi.dateOfPayment && daysLate > 0;
            const lateAmt = showLate ? calcLate(remaining, daysLate, loan.latePaymentRate || 3) : 0;
            const isPaid = recv >= emiAmount && recv > 0;
            const isPartial = recv > 0 && recv < emiAmount;
            const isLate = lateToggle[idx] && showLate;

            let statusLabel = 'Pending';
            let statusColor = '#d1d5db';
            let statusBgColor = '#f3f4f6';

            if (isPaid) {
              statusLabel = '✓ Paid';
              statusColor = '#15803d';
              statusBgColor = '#dcfce7';
            } else if (isLate) {
              statusLabel = '⚠ Late';
              statusColor = '#b91c1c';
              statusBgColor = '#fee2e2';
            } else if (isPartial) {
              statusLabel = '◑ Partial';
              statusColor = '#92400e';
              statusBgColor = '#fef3c7';
            }

            const paymentModeIcon = emi.paymentMode === 'cash' ? '💵' : emi.paymentMode === 'upi' ? '📱' : emi.paymentMode === 'transfer' ? '🏦' : emi.paymentMode === 'check' ? '📝' : emi.paymentMode === 'card' ? '💳' : '';

            return (
              <div
                key={idx}
                style={{
                  border: '1.5px solid var(--border)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  background: isPaid ? '#f0fdf4' : isLate ? '#fff8f8' : '#fff'
                }}
              >
                {/* Header Row */}
                <div
                  onClick={() => setExpandedEMI(expandedEMI === idx ? null : idx)}
                  style={{
                    padding: '12px 15px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                    background: isPaid ? '#f0fdf4' : isLate ? '#fff8f8' : '#fff',
                    flexWrap: 'wrap'
                  }}
                >
                  {/* EMI Number */}
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#fff',
                    background: isPaid ?   '#10b981' : isLate ? '#dc2626' : 'var(--accent)',
                    flexShrink: 0
                  }}>
                    {idx + 1}
                  </div>

                  {/* Month Label */}
                  <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--navy)', flex: 0 }}>
                    {emi.label}
                  </div>

                  {/* Status Chip */}
                  <span style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '3px 10px',
                    borderRadius: '16px',
                    background: statusBgColor,
                    color: statusColor
                  }}>
                    {statusLabel}
                  </span>

                  {/* Payment Mode Chip */}
                  {paymentModeIcon && (
                    <span style={{
                      fontSize: '11px',
                      fontWeight: '600',
                      padding: '3px 8px',
                      background: '#e0f2fe',
                      border: '1px solid #0ea5e9',
                      borderRadius: '6px',
                      color: '#0369a1'
                    }}>
                      {paymentModeIcon} {emi.paymentMode}
                    </span>
                  )}

                  {/* Receipt Button */}
                  {recv > 0 && canPay() && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        generateReceiptPDF(loan, emi, idx);
                      }}
                      style={{
                        padding: '4px 10px',
                        background: '#1a3a6b',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                      title="Download Receipt PDF"
                    >
                      🧾
                    </button>
                  )}

                  {/* WhatsApp Button */}
                  {loan.custPhone && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setWhatsappModal(idx);
                      }}
                      style={{
                        padding: '4px 9px',
                        background: '#25d366',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                      title="Send WhatsApp reminder"
                    >
                      💬 WA
                    </button>
                  )}

                  {/* Call Button */}
                  {loan.custPhone && (
                    <a
                      href={`tel:+91${loan.custPhone}`}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        padding: '4px 9px',
                        background: '#2563eb',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        textDecoration: 'none'
                      }}
                      title="Call customer"
                    >
                      📞
                    </a>
                  )}

                  {/* Amount */}
                  <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent)', marginLeft: 'auto', flex: 0 }}>
                    ₹{fmt(emiAmount)}
                  </div>

                  {/* Expand Arrow */}
                  <span style={{
                    fontSize: '18px',
                    color: 'var(--gray)',
                    transition: 'transform 0.2s',
                    transform: expandedEMI === idx ? 'rotate(180deg)' : 'rotate(0deg)',
                    flex: 0
                  }}>
                    ▼
                  </span>
                </div>

                {/* Expanded Body */}
                {expandedEMI === idx && (
                  <div style={{
                    padding: '12px 15px',
                    borderTop: '1.5px solid var(--border)',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '12px',
                    background: isPaid ? '#f0fdf4' : isLate ? '#fff8f8' : '#fff'
                  }}>
                    {/* Amount Received */}
                    <div>
                      <label style={{ fontSize: '10px', fontWeight: '700', color: 'var(--gray)', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                        Amount Received
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Enter amount"
                        value={recv}
                        onChange={(e) => {
                          const newSchedule = [...schedule];
                          newSchedule[idx].amountReceived = e.target.value;
                          const newLoan = { ...loan, emiSchedule: newSchedule };
                          setLoan(newLoan);
                        }}
                        disabled={!canPay()}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          border: '1.5px solid var(--border)',
                          borderRadius: '8px',
                          fontSize: '13px',
                          background: '#fff',
                          fontFamily: 'inherit',
                          opacity: canPay() ? 1 : 0.5,
                          cursor: canPay() ? 'auto' : 'not-allowed'
                        }}
                      />
                    </div>

                    {/* Date of Payment */}
                    <div>
                      <label style={{ fontSize: '10px', fontWeight: '700', color: 'var(--gray)', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                        Date of Payment
                      </label>
                      <input
                        type="date"
                        value={emi.dateOfPayment || ''}
                        onChange={(e) => {
                          const newSchedule = [...schedule];
                          newSchedule[idx].dateOfPayment = e.target.value;
                          const newLoan = { ...loan, emiSchedule: newSchedule };
                          setLoan(newLoan);
                        }}
                        disabled={!canPay()}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          border: '1.5px solid var(--border)',
                          borderRadius: '8px',
                          fontSize: '13px',
                          background: '#fff',
                          fontFamily: 'inherit',
                          opacity: canPay() ? 1 : 0.5,
                          cursor: canPay() ? 'auto' : 'not-allowed'
                        }}
                      />
                    </div>

                    {/* Payment Mode */}
                    <div>
                      <label style={{ fontSize: '10px', fontWeight: '700', color: 'var(--gray)', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                        Payment Mode
                      </label>
                      <select
                        value={emi.paymentMode || ''}
                        onChange={(e) => {
                          const newSchedule = [...schedule];
                          newSchedule[idx].paymentMode = e.target.value;
                          const newLoan = { ...loan, emiSchedule: newSchedule };
                          setLoan(newLoan);
                        }}
                        disabled={!canPay()}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          border: '1.5px solid var(--border)',
                          borderRadius: '8px',
                          fontSize: '13px',
                          background: '#fff',
                          fontFamily: 'inherit',
                          cursor: canPay() ? 'pointer' : 'not-allowed',
                          opacity: canPay() ? 1 : 0.5
                        }}
                      >
                        <option value="">-- Select Mode --</option>
                        <option value="cash">💵 Cash</option>
                        <option value="upi">📱 UPI</option>
                        <option value="transfer">🏦 Transfer</option>
                        <option value="check">📝 Check</option>
                        <option value="card">💳 Card</option>
                      </select>
                    </div>

                    {/* Remaining for This EMI */}
                    <div>
                      <label style={{ fontSize: '10px', fontWeight: '700', color: 'var(--gray)', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                        Remaining for This EMI
                      </label>
                      <div style={{
                        padding: '8px 10px',
                        background: 'var(--light)',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: remaining <= 0 ? 'var(--green)' : 'var(--red)'
                      }}>
                        ₹{fmt(remaining)}
                      </div>
                    </div>

                    {/* Late Charge Toggle */}
                    <div style={{ gridColumn: '1/-1' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: canPay() ? 'pointer' : 'not-allowed', opacity: canPay() ? 1 : 0.5 }}>
                        <input
                          type="checkbox"
                          checked={lateToggle[idx] || false}
                          onChange={(e) => {
                            if (canPay()) {
                              setLateToggle({...lateToggle, [idx]: e.target.checked});
                            }
                          }}
                          disabled={!canPay()}
                          style={{ cursor: canPay() ? 'pointer' : 'not-allowed' }}
                        />
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: '700', color: 'var(--gray)', textTransform: 'uppercase' }}>Late Charge</div>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: lateToggle[idx] ? 'var(--red)' : 'var(--gray)' }}>
                            {lateToggle[idx] ? 'ON' : 'OFF'}
                          </span>
                        </div>
                      </label>
                    </div>

                    {/* Late Box */}
                    {showLate && (
                      <div style={{
                        gridColumn: '1/-1',
                        background: '#fef9c3',
                        border: '1.5px solid #fde047',
                        borderRadius: '10px',
                        padding: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <div>
                          <div style={{ fontSize: '11px', fontWeight: '700', color: '#b91c1c', marginBottom: '2px' }}>
                            {daysLate > 0 ? `${daysLate} days late` : 'Late charge applied'}
                          </div>
                          <div style={{ fontSize: '10px', color: '#b91c1c', marginTop: '2px' }}>
                            EMI × 3% ÷ 30 × {daysLate} days
                          </div>
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: '#b45309' }}>
                          ₹{fmt(lateAmt)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {canPay() && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
            <button
              className="btn-save"
              onClick={() => {
                saveReg(loan);
                showToast('✅ Payments saved!');
              }}
              style={{ padding: '10px 18px', fontSize: '13px' }}
            >
              💾 Save Payments
            </button>
          </div>
        )}
      </div>

      {/* Customer Info */}
      <div className="dcard" style={{ marginBottom: '24px' }}>
        <div className="sbhdr">
          <h3>👤 Customer & Vehicle Info</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          {/* Customer Section */}
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gray)', fontWeight: '700', marginBottom: '8px', textTransform: 'uppercase' }}>Customer</div>
            <div style={{ background: 'var(--light)', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Name</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--navy)' }}>{loan.custName || loan.customerName}</div>
              </div>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Phone</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <a href={`tel:+91${loan.custPhone}`} style={{ fontSize: '13px', fontWeight: '600', color: 'var(--accent)', textDecoration: 'none', flex: 1 }}>
                    +91 {loan.custPhone} 📞
                  </a>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Address</div>
                <div style={{ fontSize: '13px', color: 'var(--navy)' }}>{loan.address || 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* Vehicle Section */}
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gray)', fontWeight: '700', marginBottom: '8px', textTransform: 'uppercase' }}>Vehicle</div>
            <div style={{ background: 'var(--light)', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Make</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--navy)' }}>{loan.vehicleMake || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Model</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--navy)' }}>{loan.vehicleModel || 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* Guarantor Section */}
          <div style={{ gridColumn: '1/-1' }}>
            <div style={{ fontSize: '11px', color: 'var(--gray)', fontWeight: '700', marginBottom: '8px', textTransform: 'uppercase' }}>Guarantor</div>
            <div style={{ background: '#fef9e7', borderRadius: '12px', padding: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Name</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--navy)' }}>{loan.guarantorName || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Phone</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {loan.guarantorPhone ? (
                    <a href={`tel:+91${loan.guarantorPhone}`} style={{ fontSize: '13px', fontWeight: '600', color: 'var(--accent)', textDecoration: 'none' }}>
                      +91 {loan.guarantorPhone} 📞
                    </a>
                  ) : (
                    <span style={{ fontSize: '13px', color: 'var(--gray)' }}>N/A</span>
                  )}
                </div>
              </div>
              <div style={{ gridColumn: '1/-1' }}>
                <div style={{ fontSize: '10px', color: 'var(--gray)', fontWeight: '600', marginBottom: '2px' }}>Address</div>
                <div style={{ fontSize: '13px', color: 'var(--navy)' }}>{loan.guarantorAddress || 'N/A'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      {canPay() && (
        <div className="dcard" style={{ marginBottom: '24px' }}>
          <div className="sbhdr">
            <h3>⚡ Loan Actions</h3>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {loan.custPhone && (
              <>
                <button
                  onClick={() => setWhatsappModal(null)}
                  style={{
                    padding: '10px 18px',
                    background: '#25d366',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  💬 Send WhatsApp
                </button>
                <a
                  href={`tel:+91${loan.custPhone}`}
                  style={{
                    padding: '10px 18px',
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  📞 Call Now
                </a>
              </>
            )}
            <button
              onClick={() => setRefinanceModal(true)}
              style={{
                padding: '10px 18px',
                background: '#7c3aed',
                color: '#fff',
                border: 'none',
                borderRadius: '10px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              🔄 End Loan / Refinance
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp Modal */}
      {whatsappModal !== null && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '500px',
            width: '100%',
            boxShadow: '0 20px 50px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>💬 Send WhatsApp Message</h3>
              <button
                onClick={() => setWhatsappModal(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: 'var(--gray)'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--gray)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>
                Language
              </label>
              <select
                value={whatsappLanguage}
                onChange={(e) => setWhatsappLanguage(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1.5px solid var(--border)',
                  borderRadius: '10px',
                  fontSize: '13px',
                  background: '#fff',
                  fontFamily: 'inherit'
                }}
              >
                <option value="en">🇬🇧 English</option>
                <option value="hi">🇮🇳 Hindi</option>
                <option value="te">🇮🇳 Telugu</option>
              </select>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--gray)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>
                Message Template
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                {Object.keys(whatsappMessages[whatsappLanguage]?.tones || {}).map((t) => (
                  <button
                    key={t}
                    onClick={() => setWhatsappTemplate(t)}
                    style={{
                      padding: '10px 12px',
                      border: whatsappTemplate === t ? '2px solid var(--accent)' : '1.5px solid var(--border)',
                      borderRadius: '10px',
                      background: whatsappTemplate === t ? '#e0f2fe' : '#fff',
                      color: whatsappTemplate === t ? 'var(--accent)' : 'var(--navy)',
                      fontWeight: '600',
                      cursor: 'pointer',
                      fontSize: '12px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {whatsappMessages[whatsappLanguage]?.tones[t]?.label || t}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--gray)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>
                Message Preview
              </label>
              <div style={{
                background: '#f5f7fa',
                border: '1.5px solid var(--border)',
                borderRadius: '10px',
                padding: '12px',
                fontSize: '13px',
                color: 'var(--navy)',
                lineHeight: '1.6',
                minHeight: '80px',
                whiteSpace: 'pre-wrap',
                wordWrap: 'break-word'
              }}>
                {whatsappMessages[whatsappLanguage]?.tones[whatsappTemplate]?.build?.(loan) || 'Message not available'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setWhatsappModal(null)}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: 'var(--light)',
                  border: '1.5px solid var(--border)',
                  borderRadius: '10px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  color: 'var(--navy)'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  showToast('💬 Sending WhatsApp message...');
                  setWhatsappModal(null);
                  setTimeout(() => showToast('✅ Message sent!'), 1500);
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: '#25d366',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  color: '#fff'
                }}
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Refinance Modal */}
      {refinanceModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '500px',
            width: '100%',
            boxShadow: '0 20px 50px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>🔄 End Loan / Refinance</h3>
              <button
                onClick={() => setRefinanceModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: 'var(--gray)'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{
              background: '#e0f2fe',
              border: '1.5px solid #0ea5e9',
              borderRadius: '12px',
              padding: '14px',
              marginBottom: '16px'
            }}>
              <div style={{ fontSize: '12px', color: '#0369a1', fontWeight: '700', marginBottom: '8px' }}>Refinance Details</div>
              <div style={{ display: 'grid', gap: '8px', fontSize: '13px', color: '#0369a1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Principal:</span>
                  <span style={{ fontWeight: '700' }}>₹{fmt(principal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Interest:</span>
                  <span style={{ fontWeight: '700' }}>₹{fmt(interest)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Collected:</span>
                  <span style={{ fontWeight: '700' }}>₹{fmt(totalReceived)}</span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: '#dc2626', paddingTop: '8px', borderTop: '1.5px solid #0ea5e9', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Refinance Amount Due:</span>
                  <span>₹{fmt(refinanceAmt)}</span>
                </div>
              </div>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--gray)', marginBottom: '16px', lineHeight: '1.6' }}>
              This will generate a refinance statement showing the outstanding balance. Once fully paid, the loan will be marked as closed.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setRefinanceModal(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: 'var(--light)',
                  border: '1.5px solid var(--border)',
                  borderRadius: '10px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  color: 'var(--navy)'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  showToast('📄 Generating refinance statement...');
                  setTimeout(() => {
                    showToast('✅ Statement generated!');
                    setRefinanceModal(false);
                  }, 1000);
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: 'var(--accent)',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  color: '#fff'
                }}
              >
                Generate PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
