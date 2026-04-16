// ═══════════════════════════════════════════════════════════════════════════
// GLOBAL STATE & CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════
export const STORAGE_KEY = "af_regs_v3";
export const BRAND_KEY = "af_brand_v1";
export const CRED_KEY = "af_cred_v1";
export const SAVED_FILTER_KEY = "af_saved_filter_v1";
export const LOCKOUT_KEY = "af_lockout_v1";
export const INACTIVITY_MINUTES = 10;

export const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// ═══════════════════════════════════════════════════════════════════════════
// NORMALIZATION HELPERS
// ═══════════════════════════════════════════════════════════════════════════
export const normalizeText = (s) => {
  if (!s) return "";
  return s.trim().toUpperCase().replace(/\s+/g, " ");
};

export const normalizePhone = (s) => {
  if (!s) return "";
  return s.replace(/\D/g, "").trim().slice(0, 10);
};

export const normalizeRegNo = (s) => {
  if (!s) return "";
  return s.trim().toUpperCase().replace(/\s+/g, "").replace(/[^A-Z0-9]/g, "");
};

// ═══════════════════════════════════════════════════════════════════════════
// AUDIT LOG
// ═══════════════════════════════════════════════════════════════════════════
export const addAuditLog = (reg, event, detail = "", currentRole = "admin") => {
  if (!reg.auditLog) reg.auditLog = [];
  reg.auditLog.unshift({
    event,
    detail,
    role: currentRole,
    timestamp: new Date().toISOString()
  });
  if (reg.auditLog.length > 50) reg.auditLog.length = 50;
};

export const renderAuditLog = (reg) => {
  if (!reg.auditLog || reg.auditLog.length === 0) {
    return [];
  }
  const iconMap = {
    "create": "✨", "edit": "✏️", "payment": "💳", "note": "📝", "delete": "🗑️", "view": "👁️"
  };
  return reg.auditLog.map(e => ({
    event: e.event,
    detail: e.detail || "",
    role: e.role || "admin",
    timestamp: new Date(e.timestamp),
    icon: iconMap[e.event] || "📌"
  }));
};

// ═══════════════════════════════════════════════════════════════════════════
// LOCKOUT
// ═══════════════════════════════════════════════════════════════════════════
export const getLockout = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCKOUT_KEY) || "{}");
  } catch {
    return {};
  }
};

export const setLockout = (obj) => {
  localStorage.setItem(LOCKOUT_KEY, JSON.stringify(obj));
};

export const checkLockout = () => {
  const l = getLockout();
  if (!l.until) return false;
  if (Date.now() < l.until) return true;
  setLockout({});
  return false;
};

export const recordFailedAttempt = () => {
  const l = getLockout();
  const count = (l.count || 0) + 1;
  if (count >= 5) {
    const until = Date.now() + 5 * 60 * 1000;
    setLockout({ count, until });
    return { locked: true, until };
  }
  setLockout({ count, until: null });
  return { locked: false, count };
};

export const clearLockout = () => {
  setLockout({});
};

export const getLockoutTimeRemaining = () => {
  const l = getLockout();
  if (!l.until || Date.now() >= l.until) return null;
  const secs = Math.ceil((l.until - Date.now()) / 1000);
  const mins = Math.floor(secs / 60);
  const s = secs % 60;
  return `${mins}:${String(s).padStart(2, "0")}`;
};

// ═══════════════════════════════════════════════════════════════════════════
// NPA RISK SCORING
// ═══════════════════════════════════════════════════════════════════════════
export const calcNPARisk = (reg) => {
  const sched = reg.emiSchedule || [];
  const now = new Date();
  let score = 0;

  sched.forEach(e => {
    const parts = e.label.split(" ");
    const mIdx = MON.indexOf(parts[0]);
    const yr = parseInt(parts[1]);
    if (isNaN(yr) || mIdx < 0) return;
    const isPast = new Date(yr, mIdx + 1, 0) < now;
    const recv = parseFloat(e.amountReceived) || 0;
    const emi = parseFloat(e.emiAmount) || 0;
    if (isPast && recv === 0) score += 3;
    else if (isPast && recv > 0 && recv < emi) score += 1;
    if (e.latePaymentOn) score += 1;
  });

  if (score === 0) return { level: "Low", cls: "npa-low", icon: "🟢" };
  if (score <= 4) return { level: "Medium", cls: "npa-medium", icon: "🟡" };
  return { level: "High", cls: "npa-high", icon: "🔴" };
};

// ═══════════════════════════════════════════════════════════════════════════
// ROLE-BASED ACCESS
// ═══════════════════════════════════════════════════════════════════════════
export const canEdit = (role) => role === "admin";
export const canDelete = (role) => role === "admin";
export const canPay = (role) => role === "admin" || role === "operator";

// ═══════════════════════════════════════════════════════════════════════════
// FORMATTING & CALCULATIONS
// ═══════════════════════════════════════════════════════════════════════════
export const roundUp10 = (n) => {
  n = parseFloat(n || 0);
  if (n <= 1) return n;
  return Math.ceil(n / 10) * 10;
};

export const fmt = (n) => {
  return roundUp10(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
};

export const calcDaysLate = (label, dateOfPayment, dueDay) => {
  if (!dateOfPayment || !dueDay || !label) return 0;
  const parts = label.split(" ");
  const mIdx = MON.indexOf(parts[0]);
  const yr = parseInt(parts[1]);
  if (isNaN(yr) || mIdx < 0) return 0;
  const dueDayInt = parseInt(dueDay);
  const dueDate = new Date(yr, mIdx, dueDayInt || 1);
  const paidDate = new Date(dateOfPayment);
  const diffMs = paidDate - dueDate;
  const days = Math.ceil(diffMs / 86400000);
  return days > 0 ? days : 0;
};

export const calcLate = (emiAmt, daysLate, ratePercent) => {
  const rate = parseFloat(ratePercent || 0) || 3;
  const amount = parseFloat(emiAmt || 0);
  const days = parseInt(daysLate || 0);
  if (days <= 0 || amount <= 0) return 0;
  const daily = (amount * rate / 100) / 30;
  return roundUp10(daily * days);
};

export const calcLateForEntry = (e, dueDay, latePaymentRate) => {
  if (!e.latePaymentOn || !e.dateOfPayment) return 0;
  const amountReceived = parseFloat(e.amountReceived) || 0;
  const emiAmount = parseFloat(e.emiAmount) || 0;
  const remainingAmount = Math.max(0, emiAmount - amountReceived);
  const daysLate = calcDaysLate(e.label, e.dateOfPayment, dueDay);
  if (daysLate <= 0) return 0;
  return calcLate(remainingAmount, daysLate, latePaymentRate);
};

export const calcEMI = (p, r, t) => {
  p = parseFloat(p);
  r = parseFloat(r);
  t = parseInt(t);
  if (!p || !r || !t) return 0;
  return roundUp10(((p * (r / 100) * t) + p) / t);
};

export const buildSchedule = (startDate, tenure, emiAmt) => {
  const out = [];
  const d = new Date(startDate);
  for (let i = 0; i < tenure; i++) {
    const dt = new Date(d.getFullYear(), d.getMonth() + i + 1, d.getDate());
    out.push({
      label: MON[dt.getMonth()] + " " + dt.getFullYear(),
      emiAmount: roundUp10(parseFloat(emiAmt)),
      amountReceived: "",
      dateOfPayment: "",
      latePaymentOn: false
    });
  }
  return out;
};

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE
// ═══════════════════════════════════════════════════════════════════════════
export const getCredentials = () => {
  try {
    const stored = localStorage.getItem(CRED_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return { firm: "DEMO", pass: "demo123" };
};

export const setCredentials = (firm, pass) => {
  localStorage.setItem(CRED_KEY, JSON.stringify({ firm, pass }));
};

export const getBranding = () => {
  try {
    const stored = localStorage.getItem(BRAND_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return {
    firmName: "AutoFinance",
    firmAddress: "",
    adminContact: "",
    logoUrl: ""
  };
};

export const setBranding = (obj) => {
  localStorage.setItem(BRAND_KEY, JSON.stringify(obj));
};

export const getSavedFilter = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVED_FILTER_KEY) || "null");
  } catch {
    return null;
  }
};

export const saveSavedFilter = (filter, sort, query) => {
  const obj = {
    filter,
    sort,
    query,
    savedAt: new Date().toISOString()
  };
  localStorage.setItem(SAVED_FILTER_KEY, JSON.stringify(obj));
};

export const clearSavedFilter = () => {
  localStorage.removeItem(SAVED_FILTER_KEY);
};

// ═══════════════════════════════════════════════════════════════════════════
// REGISTRATION OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════
export const loadRegs = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveRegs = (regs) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(regs));
};

export const findReg = (regs, regNo) => {
  return regs.find(r => r.regNo === normalizeRegNo(regNo));
};

export const addOrUpdateReg = (regs, reg) => {
  const idx = regs.findIndex(r => r.regNo === reg.regNo);
  if (idx >= 0) {
    regs[idx] = reg;
  } else {
    regs.push(reg);
  }
  return regs;
};

export const deleteReg = (regs, regNo) => {
  return regs.filter(r => r.regNo !== normalizeRegNo(regNo));
};

// ═══════════════════════════════════════════════════════════════════════════
// EXPORT TO CSV/EXCEL
// ═══════════════════════════════════════════════════════════════════════════
export const exportToJSON = (regs, filename = "autofinance-backup.json") => {
  const data = JSON.stringify(regs, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const importFromJSON = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        resolve(data);
      } catch (err) {
        reject(new Error("Invalid JSON file"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
};
