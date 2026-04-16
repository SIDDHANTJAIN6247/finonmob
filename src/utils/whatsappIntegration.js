// WhatsApp Integration Utility
const WHATSAPP_TEMPLATES = {
  en: {
    friendly: 'Hi {name}! 👋 Your EMI for {month} is due on {dueDay}. Amount: ₹{amount}. Please pay on time. Thanks! 🙏',
    formal: 'This is a payment reminder for registration {regNo}. EMI for {month} is due on {dueDay}. Amount: ₹{amount}.',
    urgent: '🚨 URGENT: EMI for {month} ({regNo}) is OVERDUE. Amount: ₹{amount}. Please pay immediately.',
    short: '{month}: ₹{amount} due on {dueDay}',
  },
  hi: {
    friendly: 'नमस्ते {name}! 👋 आपकी {month} की EMI {dueDay} को देय है। राशि: ₹{amount}। समय पर भुगतान करें। धन्यवाद! 🙏',
    formal: 'यह रजिस्ट्रेशन {regNo} के लिए भुगतान अनुस्मारक है। {month} की EMI {dueDay} को देय है। राशि: ₹{amount}।',
    urgent: '🚨 आपातकाल: {month} ({regNo}) की EMI अतिदेय है। राशि: ₹{amount}। तुरंत भुगतान करें।',
    short: '{month}: ₹{amount} {dueDay} को देय है',
  },
  te: {
    friendly: 'హాయ్ {name}! 👋 మీ {month} EMI {dueDay}కి చెల్లించవలసి ఉంది. మొత్తం: ₹{amount}. సమయానికి చెల్లించండి. ధన్యవాదాలు! 🙏',
    formal: 'ఇది రిజిస్ట్రేషన్ {regNo}కు చెల్లింపు రిమైండర్. {month} EMI {dueDay}కి చెల్లించవలసి ఉంది. మొత్తం: ₹{amount}.',
    urgent: '🚨 అత్యవసర: {month} ({regNo}) EMI విలంబం. మొత్తం: ₹{amount}. వెంటనే చెల్లించండి.',
    short: '{month}: ₹{amount} {dueDay}కి',
  },
};

export function buildWhatsAppMessage(reg, emiEntry, emiIndex, language = 'en', template = 'friendly') {
  const templates = WHATSAPP_TEMPLATES[language] || WHATSAPP_TEMPLATES.en;
  let msg = templates[template] || templates.friendly;

  // Replace placeholders
  msg = msg.replace('{name}', reg.custName?.split(' ')[0] || 'Customer');
  msg = msg.replace('{month}', emiEntry.label);
  msg = msg.replace('{dueDay}', reg.dueDay || '5');
  msg = msg.replace('{amount}', emiEntry.emiAmount?.toString() || '0');
  msg = msg.replace('{regNo}', reg.regNo);

  return msg;
}

export function sendWhatsAppMessage(phone, message) {
  // Format phone number for WhatsApp
  let formattedPhone = phone.replace(/\D/g, '');
  if (formattedPhone.length === 10) {
    formattedPhone = '91' + formattedPhone; // India country code
  }

  const encodedMessage = encodeURIComponent(message);
  const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
  
  window.open(whatsappUrl, '_blank');
}

export function getWhatsAppLinkWithMessage(phone, message) {
  let formattedPhone = phone.replace(/\D/g, '');
  if (formattedPhone.length === 10) {
    formattedPhone = '91' + formattedPhone;
  }
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
}
