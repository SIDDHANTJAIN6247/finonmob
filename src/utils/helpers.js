// Constants
export const STORAGE_KEY = 'af_regs_v3';
export const BRAND_KEY = 'af_brand_v1';
export const CRED_KEY = 'af_cred_v1';
export const SAVED_FILTER_KEY = 'af_saved_filter_v1';
export const LOCKOUT_KEY = 'af_lockout_v1';
export const CUSTOM_FORMULAS_KEY = 'af_custom_formulas_v1';
export const INACTIVITY_MINUTES = 10;

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ═══════════════════════════════════════════════════════════════════════════
// NORMALIZATION HELPERS
// ═══════════════════════════════════════════════════════════════════════════
export function normalizeText(s) {
  if (!s) return '';
  return s.trim().toUpperCase().replace(/\s+/g, ' ');
}

export function normalizePhone(s) {
  if (!s) return '';
  return s.replace(/\D/g, '').trim().slice(0, 10);
}

export function normalizeRegNo(s) {
  if (!s) return '';
  return s.trim().toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9]/g, '');
}

// ═══════════════════════════════════════════════════════════════════════════
// FORMATTING & CALCULATIONS
// ═══════════════════════════════════════════════════════════════════════════
export function roundUp10(n) {
  n = parseFloat(n || 0);
  if (n <= 1) return n;
  return Math.ceil(n / 10) * 10;
}

export function fmt(n) {
  return roundUp10(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function fmtPrecise(n) {
  return parseFloat(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

// ═══════════════════════════════════════════════════════════════════════════
// DATE & LATE PAYMENT CALCULATIONS
// ═══════════════════════════════════════════════════════════════════════════
export function getDaysInMonth(monthIndex, year) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function calcDaysLate(label, dateOfPayment, dueDay) {
  // Exact HTML logic: returns just the number of days late
  if (!dateOfPayment || !dueDay || !label) return 0;
  const parts = label.split(' ');
  const mIdx = MON.indexOf(parts[0]);
  const yr = parseInt(parts[1]);
  if (isNaN(yr) || mIdx < 0) return 0;
  // Create due date
  const dueDayInt = parseInt(dueDay);
  const dueDate = new Date(yr, mIdx, dueDayInt || 1);
  // Payment date
  const paidDate = new Date(dateOfPayment);
  // Calculate difference in days (using ceil like HTML)
  const diffMs = paidDate - dueDate;
  const days = Math.ceil(diffMs / 86400000);
  return days > 0 ? days : 0;
}

/**
 * Get days late from ISO date string (YYYY-MM-DD)
 * @param {String} isoDateString - Date in ISO format
 * @returns {number} Days late (0 if not late)
 */
export function getDaysLateFromISODate(isoDateString) {
  if (!isoDateString) return 0;
  try {
    const due = new Date(isoDateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    const diffTime = today - due;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  } catch (e) {
    console.warn('Error calculating days late:', e);
    return 0;
  }
}

export function calcLate(emiAmt, daysLate, ratePercent) {
  const formulas = getCustomFormulas();
  if (formulas.lateFormula) {
    try {
      const Amount = parseFloat(emiAmt) || 0;
      const R = parseFloat(ratePercent || 0) || 3;
      const Days = parseInt(daysLate || 0);
      const result = eval(formulas.lateFormula);
      return roundUp10(Math.max(0, result));
    } catch (e) {
      console.warn('Custom late formula error, using default:', e);
    }
  }
  // Default formula: Amount × Rate% ÷ 30 × Days
  const rate = parseFloat(ratePercent || 0) || 3;
  const amount = parseFloat(emiAmt || 0);
  const days = parseInt(daysLate || 0);
  if (days <= 0 || amount <= 0) return 0;
  const daily = (amount * rate / 100) / 30;
  return roundUp10(daily * days);
}

export function calcLateForEntry(e, dueDay, latePaymentRate) {
  // Calculate late charges only if payment date is entered and toggle is ON
  if (!e.latePaymentOn || !e.dateOfPayment) return 0;
  const amountReceived = parseFloat(e.amountReceived) || 0;
  const emiAmount = parseFloat(e.emiAmount) || 0;
  const remainingAmount = Math.max(0, emiAmount - amountReceived);
  const daysLate = calcDaysLate(e.label, e.dateOfPayment, dueDay);
  // Only apply if actually late (days > 0)
  if (daysLate <= 0) return 0;
  return calcLate(remainingAmount, daysLate, latePaymentRate);
}

// ═══════════════════════════════════════════════════════════════════════════
// NPA & RISK CALCULATIONS
// ═══════════════════════════════════════════════════════════════════════════
export function calcNPARisk(reg) {
  if (!reg.emiSchedule || reg.emiSchedule.length === 0) return { risk: 'none', label: '✓ Safe', daysLate: 0 };

  const latest = reg.emiSchedule.reduce((prev, current) => {
    if (!current.dateOfPayment || current.dateOfPayment.toLowerCase() === 'pending' || !current.dateOfPayment) return prev;
    const parts = current.dateOfPayment.split('-');
    if (parts.length !== 3) return prev;
    const currentDate = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
    const prevDate = prev?.date || new Date('1970-01-01');
    return currentDate > prevDate ? { ...prev, ...current, date: currentDate } : prev;
  }, null);

  if (!latest) return { risk: 'pending', label: '⏳ Pending', daysLate: 0 };

  const { daysLate } = calcDaysLate('', latest.dateOfPayment, reg.dueDay || 5);

  if (daysLate <= 30) return { risk: 'safe', label: '✓ Safe', daysLate };
  if (daysLate <= 60) return { risk: 'warning', label: '⚠ Warning', daysLate };
  if (daysLate <= 90) return { risk: 'serious', label: '🔴 Serious', daysLate };
  return { risk: 'severe', label: '🚨 Severe - NPA', daysLate };
}

// ═══════════════════════════════════════════════════════════════════════════
// EMI CALCULATION & SCHEDULE
// ═══════════════════════════════════════════════════════════════════════════
export function calcEMI(p, r, t) {
  p = parseFloat(p);
  r = parseFloat(r);
  t = parseInt(t);
  if (!p || !r || !t) return 0;
  
  const formulas = getCustomFormulas();
  if (formulas.emiFormula) {
    try {
      const P = p,
        R = r,
        T = t;
      const result = eval(formulas.emiFormula);
      return roundUp10(result);
    } catch (e) {
      console.warn('Custom EMI formula error, using default:', e);
    }
  }
  
  // Default: ((P × R% × T) + P) / T
  return roundUp10(((p * (r / 100) * t) + p) / t);
}

export function buildSchedule(startDate, tenure, emiAmt) {
  const out = [];
  const d = new Date(startDate);
  for (let i = 0; i < tenure; i++) {
    const dt = new Date(d.getFullYear(), d.getMonth() + i + 1, d.getDate());
    out.push({
      label: MON[dt.getMonth()] + ' ' + dt.getFullYear(),
      emiAmount: roundUp10(parseFloat(emiAmt)),
      amountReceived: '',
      dateOfPayment: '',
      latePaymentOn: false,
      latePaymentCharge: 0,
    });
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════════
// AUDIT LOG
// ═══════════════════════════════════════════════════════════════════════════
export function addAuditLog(reg, event, detail = '', currentRole) {
  if (!reg.auditLog) reg.auditLog = [];
  reg.auditLog.unshift({
    event,
    detail,
    role: currentRole,
    timestamp: new Date().toISOString(),
  });
  if (reg.auditLog.length > 50) reg.auditLog.length = 50;
  return reg;
}

export function formatAuditTime(isoString) {
  const date = new Date(isoString);
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${d}/${m}/${y} ${h}:${min}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// LOCKOUT MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════
export function getLockout() {
  try {
    return JSON.parse(localStorage.getItem(LOCKOUT_KEY) || '{}');
  } catch {
    return {};
  }
}

export function setLockout(obj) {
  localStorage.setItem(LOCKOUT_KEY, JSON.stringify(obj));
}

export function checkLockout() {
  const lockout = getLockout();
  if (!lockout.lockedUntil) return false;

  const now = Date.now();
  if (now < lockout.lockedUntil) {
    const minutesLeft = Math.ceil((lockout.lockedUntil - now) / 60000);
    return { locked: true, minutesLeft };
  }

  clearLockout();
  return false;
}

export function recordFailedAttempt() {
  const lockout = getLockout();
  const attempts = (lockout.attempts || 0) + 1;

  if (attempts >= 3) {
    const lockedFor = 15 * 60 * 1000; // 15 minutes
    setLockout({
      attempts,
      lastAttempt: Date.now(),
      lockedUntil: Date.now() + lockedFor,
    });
    return false;
  }

  setLockout({
    attempts,
    lastAttempt: Date.now(),
  });
  return true;
}

export function clearLockout() {
  setLockout({});
}

// ═══════════════════════════════════════════════════════════════════════════
// FILTER MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════
export function getSavedFilter() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_FILTER_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveSavedFilter(filter) {
  localStorage.setItem(SAVED_FILTER_KEY, JSON.stringify(filter));
}

export function clearSavedFilter() {
  localStorage.removeItem(SAVED_FILTER_KEY);
}

// ═══════════════════════════════════════════════════════════════════════════
// CREDENTIALS MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════
export function getCredentials() {
  try {
    return JSON.parse(localStorage.getItem(CRED_KEY) || '{}');
  } catch {
    return {};
  }
}

export function setCredentials(creds) {
  localStorage.setItem(CRED_KEY, JSON.stringify(creds));
}

// ═══════════════════════════════════════════════════════════════════════════
// PERMISSION CHECKS
// ═══════════════════════════════════════════════════════════════════════════
export function canEdit(role) {
  return role === 'admin';
}

export function canDelete(role) {
  return role === 'admin';
}

export function canPay(role) {
  return role === 'admin' || role === 'operator';
}

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOM FORMULAS MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════
export function getCustomFormulas() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_FORMULAS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveCustomFormulas(emiFormula, lateFormula, refiFormula) {
  const formulas = {
    emiFormula: (emiFormula || '').trim(),
    lateFormula: (lateFormula || '').trim(),
    refiFormula: (refiFormula || '').trim(),
  };
  localStorage.setItem(CUSTOM_FORMULAS_KEY, JSON.stringify(formulas));
  return formulas;
}

// ═══════════════════════════════════════════════════════════════════════════
// BIOMETRIC MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════
const BIOMETRIC_KEY = 'af_biometric_v1';
const BIOMETRIC_ENABLED_KEY = 'af_biometric_enabled_v1';

export function isBiometricAvailable() {
  return window.PublicKeyCredential !== undefined && navigator.credentials !== undefined;
}

export function isBiometricEnabled() {
  return localStorage.getItem(BIOMETRIC_ENABLED_KEY) === '1';
}

export function setBiometricEnabled(enabled) {
  localStorage.setItem(BIOMETRIC_ENABLED_KEY, enabled ? '1' : '0');
}

export function getBiometricCredentials() {
  try {
    return JSON.parse(localStorage.getItem(BIOMETRIC_KEY) || 'null');
  } catch {
    return null;
  }
}

export function saveBiometricCredentials(credentials) {
  localStorage.setItem(BIOMETRIC_KEY, JSON.stringify(credentials));
}

// ═══════════════════════════════════════════════════════════════════════════
// REMINDER MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════
const REMINDER_SETTINGS_KEY = 'af_reminder_settings_v1';
const REMINDER_HISTORY_KEY = 'af_reminder_history_v1';

export function getReminderSettings() {
  try {
    return JSON.parse(localStorage.getItem(REMINDER_SETTINGS_KEY) || '{}');
  } catch {
    return { daysBeforeDue: 3, enablePush: true, enableSMS: false, enableEmail: false };
  }
}

export function saveReminderSettings(settings) {
  localStorage.setItem(REMINDER_SETTINGS_KEY, JSON.stringify(settings));
}

export function getReminderHistory() {
  try {
    return JSON.parse(localStorage.getItem(REMINDER_HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

export function addReminderToHistory(regNo, emiMonth) {
  const history = getReminderHistory();
  const today = new Date().toISOString().split('T')[0];
  history.push({ regNo, emiMonth, sentDate: today });
  // Keep only last 1000 entries
  if (history.length > 1000) history.shift();
  localStorage.setItem(REMINDER_HISTORY_KEY, JSON.stringify(history));
}

export function hasReminderBeenSent(regNo, emiMonth) {
  const history = getReminderHistory();
  const today = new Date().toISOString().split('T')[0];
  return history.some(h => h.regNo === regNo && h.emiMonth === emiMonth && h.sentDate === today);
}

// ═══════════════════════════════════════════════════════════════════════════
// OFFLINE SYNC
// ═══════════════════════════════════════════════════════════════════════════
const OFFLINE_QUEUE_KEY = 'af_offline_sync_v1';

export function addToOfflineQueue(action, data) {
  const queue = getOfflineQueue();
  queue.push({ action, data, timestamp: new Date().toISOString() });
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}

export function getOfflineQueue() {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function clearOfflineQueue() {
  localStorage.removeItem(OFFLINE_QUEUE_KEY);
}

// ═══════════════════════════════════════════════════════════════════════════
// CLOUD SYNC & BACKUP
// ═══════════════════════════════════════════════════════════════════════════
const BACKUP_URL_KEY = 'af_script_url';
const BACKUP_LOG_KEY = 'af_backup_log';

export function getBackupUrl() {
  return localStorage.getItem(BACKUP_URL_KEY) || '';
}

export function setBackupUrl(url) {
  localStorage.setItem(BACKUP_URL_KEY, url);
}

export function getBackupLog() {
  try {
    return JSON.parse(localStorage.getItem(BACKUP_LOG_KEY) || '{}');
  } catch {
    return {};
  }
}

export function setBackupLog(log) {
  localStorage.setItem(BACKUP_LOG_KEY, JSON.stringify(log));
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════
export function generateSheetCode(regNo) {
  // Sheet code is simply the registration number
  return regNo;
}

// ═══════════════════════════════════════════════════════════════════════════
// ADVANCED LOAN CALCULATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate total amount paid towards a loan
 * @param {Object} loan - Loan object with emiSchedule
 * @returns {number} Total paid amount
 */
export function calcTotalPaid(loan) {
  if (!loan.emiSchedule) return 0;
  return loan.emiSchedule.reduce((sum, emi) => {
    if (emi.payments) {
      return sum + emi.payments.reduce((s, p) => s + p.amount, 0);
    }
    return sum + (emi.paid ? emi.emi : 0);
  }, 0);
}

/**
 * Calculate remaining loan balance
 * @param {Object} loan - Loan object
 * @returns {number} Remaining balance
 */
export function calcLoanBalance(loan) {
  const totalPaid = calcTotalPaid(loan);
  const totalDisbursed = parseFloat(loan.loanAmount) || 0;
  return Math.max(0, totalDisbursed - totalPaid);
}

/**
 * Calculate total late fees/charges
 * @param {Object} loan - Loan object
 * @returns {number} Total late fees
 */
export function calcTotalLateCharges(loan) {
  if (!loan.emiSchedule) return 0;
  return loan.emiSchedule.reduce((sum, emi) => {
    return sum + (emi.totalLateFeesPaid || 0);
  }, 0);
}

/**
 * Calculate EMI amount paid for specific EMI
 * @param {Object} emi - EMI entry
 * @returns {number} Amount paid
 */
export function calcEMIPaid(emi) {
  if (emi.payments) {
    return emi.payments.reduce((sum, p) => sum + p.amount, 0);
  }
  return emi.paid ? (emi.emi || 0) : 0;
}

/**
 * Calculate remaining EMIs in the schedule
 * @param {Object} loan - Loan object
 * @returns {number} Number of pending EMIs
 */
export function calcRemainingEMIs(loan) {
  if (!loan.emiSchedule) return 0;
  return loan.emiSchedule.filter(emi => !emi.paid).length;
}

/**
 * Calculate settlement amount (what customer needs to pay to close loan)
 * @param {Object} loan - Loan object
 * @returns {number} Settlement amount
 */
export function calcSettlementAmount(loan) {
  const remainingEMIs = loan.emiSchedule?.filter(emi => !emi.paid) || [];
  const principalRemaining = remainingEMIs.reduce((sum, emi) => sum + (emi.emi || 0), 0);
  
  // Add any pending late charges
  const pendingLateCharges = remainingEMIs.reduce((sum, emi) => {
    const daysLate = calcDaysLate(emi.dueDate);
    const lateCharge = calcLate(emi, emi, emi.emi || 0, daysLate, loan.interestRate || 3);
    return sum + Math.max(0, lateCharge - (emi.totalLateFeesPaid || 0));
  }, 0);
  
  return principalRemaining + pendingLateCharges;
}

/**
 * Calculate refinance balance (principal + interest for remaining period)
 * @param {Object} loan - Loan object
 * @param {number} discountPercent - Optional discount percentage
 * @returns {number} Refinance balance
 */
export function calcRefinanceBalance(loan, discountPercent = 0) {
  const remainingEMIs = loan.emiSchedule?.filter(emi => !emi.paid) || [];
  const principalRemaining = remainingEMIs.reduce((sum, emi) => sum + (emi.emi || 0), 0);
  
  // Apply discount if provided
  const discountAmount = (principalRemaining * discountPercent) / 100;
  const discountedAmount = principalRemaining - discountAmount;
  
  return Math.max(0, discountedAmount);
}

/**
 * Calculate new EMI after refinance
 * @param {Object} loan - Loan object
 * @param {number} refinanceBalance - Balance to refinance
 * @param {number} newRate - New interest rate
 * @param {number} newTenure - New tenure in months
 * @returns {number} New EMI amount
 */
export function calcNewEMIAfterRefinance(refinanceBalance, newRate, newTenure) {
  return calcEMI(refinanceBalance, newRate, newTenure);
}

/**
 * Calculate EMI for custom formula
 * @param {Object} loan - Loan object  
 * @param {Object} emi - EMI entry
 * @param {number} emiAmount - EMI amount
 * @param {number} daysLate - Days late
 * @param {number} interestRate - Interest rate
 * @returns {number} Late charge amount
 */

/**
 * Calculate effective interest rate (EIR) for a loan
 * @param {Object} loan - Loan object
 * @returns {number} Effective interest rate percentage
 */
export function calcEffectiveInterestRate(loan) {
  const principal = parseFloat(loan.loanAmount) || 0;
  const emiAmount = parseFloat(loan.emiAmount) || 0;
  const tenure = parseInt(loan.tenure) || 1;
  
  const totalPaid = emiAmount * tenure;
  const totalInterest = totalPaid - principal;
  const totalYears = tenure / 12;
  
  return totalYears > 0 ? ((totalInterest / principal) / totalYears) * 100 : 0;
}

/**
 * Get list of upcoming EMIs (not yet due)
 * @param {Object} loan - Loan object
 * @returns {Array} Upcoming EMIs
 */
export function getUpcomingEMIs(loan) {
  if (!loan.emiSchedule) return [];
  const today = new Date();
  return loan.emiSchedule.filter(emi => {
    if (emi.paid) return false;
    const dueDate = new Date(emi.dueDate);
    return dueDate >= today;
  });
}

/**
 * Get overdue EMIs
 * @param {Object} loan - Loan object
 * @returns {Array} Overdue EMIs
 */
export function getOverdueEMIs(loan) {
  if (!loan.emiSchedule) return [];
  return loan.emiSchedule.filter(emi => {
    if (emi.paid) return false;
    const daysLate = calcDaysLate(emi.dueDate);
    return daysLate > 0;
  });
}

