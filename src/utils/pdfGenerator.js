// PDF Receipt Generation Utility
export async function generateReceiptPDF(reg, emiEntry, emiIndex) {
  return new Promise((resolve) => {
    loadJsPDF(async () => {
      await _doGenerateReceiptPDF(reg, emiEntry, emiIndex);
      resolve();
    });
  });
}

function loadJsPDF(callback) {
  if (window.jspdf) {
    callback();
    return;
  }
  const script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  script.onload = callback;
  script.onerror = () => {
    alert('Could not load PDF library. Please ensure you are connected to the internet.');
  };
  document.head.appendChild(script);
}

async function _doGenerateReceiptPDF(reg, emiEntry, emiIndex) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  let yPos = margin;

  // Header
  doc.setFontSize(16);
  doc.text('PAYMENT RECEIPT', margin, yPos);
  yPos += 8;

  doc.setFontSize(10);
  doc.text(`Firm: ${reg.custName || 'N/A'}`, margin, yPos);
  yPos += 6;
  doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, yPos);
  yPos += 10;

  // Receipt Details
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.text('Registration Details:', margin, yPos);
  yPos += 6;

  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  const details = [
    `Registration No: ${reg.regNo}`,
    `Customer: ${reg.custName}`,
    `Phone: ${reg.custPhone}`,
    `Vehicle: ${reg.vehicleMake} ${reg.vehicleModel}`,
    `Principal Amount: ₹${reg.loanAmount?.toLocaleString('en-IN')}`,
    `ROI: ${reg.roi}%`,
    `Tenure: ${reg.tenure} months`,
  ];

  details.forEach(detail => {
    doc.text(detail, margin, yPos);
    yPos += 6;
  });

  yPos += 4;

  // EMI Details
  doc.setFont(undefined, 'bold');
  doc.text('EMI Payment Details:', margin, yPos);
  yPos += 6;

  doc.setFont(undefined, 'normal');
  const emiDetails = [
    `Month: ${emiEntry.label}`,
    `EMI Amount: ₹${emiEntry.emiAmount?.toLocaleString('en-IN')}`,
    `Amount Paid: ₹${emiEntry.amountReceived?.toLocaleString('en-IN') || '0'}`,
    `Payment Date: ${emiEntry.dateOfPayment || 'Pending'}`,
  ];

  if (emiEntry.latePaymentOn && emiEntry.latePaymentCharge) {
    emiDetails.push(`Late Charge: ₹${emiEntry.latePaymentCharge?.toLocaleString('en-IN')}`);
  }

  emiDetails.forEach(detail => {
    doc.text(detail, margin, yPos);
    yPos += 6;
  });

  yPos += 6;

  // Footer
  doc.setFontSize(9);
  doc.text('This is a computer-generated receipt. No signature required.', margin, pageHeight - 20);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, margin, pageHeight - 10);

  // Save PDF
  doc.save(`Receipt-${reg.regNo}-${emiIndex}.pdf`);
}

export async function printRefinance(regNo, refinanceAmt, months, interest, totalRecv) {
  const { jsPDF } = window.jspdf;
  if (!jsPDF) {
    alert('PDF library not available');
    return;
  }

  const doc = new jsPDF();
  const margin = 15;
  let yPos = margin;

  doc.setFontSize(14);
  doc.text('REFINANCE CALCULATION', margin, yPos);
  yPos += 10;

  doc.setFontSize(10);
  const refinanceDetails = [
    `Registration: ${regNo}`,
    `Refinance Amount: ₹${refinanceAmt?.toLocaleString('en-IN')}`,
    `Remaining Months: ${months}`,
    `Interest: ₹${interest?.toLocaleString('en-IN')}`,
    `Total Recovery: ₹${totalRecv?.toLocaleString('en-IN')}`,
    `Generated: ${new Date().toLocaleString()}`,
  ];

  refinanceDetails.forEach(detail => {
    doc.text(detail, margin, yPos);
    yPos += 6;
  });

  doc.save(`Refinance-${regNo}.pdf`);
}
