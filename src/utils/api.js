/**
 * API Service Module (Future Integration)
 * Replace localStorage with backend REST API calls
 * 
 * Usage:
 * import * as api from './api';
 * const loans = await api.getLoans();
 */

const BASE_URL = process.env.VITE_API_URL || 'http://localhost:3001/api';

// ═══════════════════════════════════════════════════════════════════════════
// Helper: Create headers with auth token
// ═══════════════════════════════════════════════════════════════════════════
function getHeaders() {
  const token = localStorage.getItem('af_auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════════════
export async function login(firmName, password, role) {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firmName, password, role }),
  });

  if (!response.ok) throw new Error('Login failed');

  const data = await response.json();
  localStorage.setItem('af_auth_token', data.token);
  return data;
}

export async function logout() {
  localStorage.removeItem('af_auth_token');
  return fetch(`${BASE_URL}/auth/logout`, {
    method: 'POST',
    headers: getHeaders(),
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// LOANS
// ═══════════════════════════════════════════════════════════════════════════
export async function getLoans(filter = {}) {
  const params = new URLSearchParams(filter);
  const response = await fetch(`${BASE_URL}/loans?${params}`, {
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch loans');
  return response.json();
}

export async function getLoan(regNo) {
  const response = await fetch(`${BASE_URL}/loans/${regNo}`, {
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Loan not found');
  return response.json();
}

export async function createLoan(loanData) {
  const response = await fetch(`${BASE_URL}/loans`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(loanData),
  });
  if (!response.ok) throw new Error('Failed to create loan');
  return response.json();
}

export async function updateLoan(regNo, updates) {
  const response = await fetch(`${BASE_URL}/loans/${regNo}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  if (!response.ok) throw new Error('Failed to update loan');
  return response.json();
}

export async function deleteLoan(regNo) {
  const response = await fetch(`${BASE_URL}/loans/${regNo}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Failed to delete loan');
  return response.json();
}

// ═══════════════════════════════════════════════════════════════════════════
// EMI & PAYMENTS
// ═══════════════════════════════════════════════════════════════════════════
export async function getEemiSchedule(regNo) {
  const response = await fetch(`${BASE_URL}/loans/${regNo}/emi-schedule`, {
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch EMI schedule');
  return response.json();
}

export async function recordPayment(regNo, emiIndex, paymentDate, amount) {
  const response = await fetch(`${BASE_URL}/loans/${regNo}/payment`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ emiIndex, paymentDate, amount }),
  });
  if (!response.ok) throw new Error('Failed to record payment');
  return response.json();
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPANY SETTINGS
// ═══════════════════════════════════════════════════════════════════════════
export async function getBrandConfig() {
  const response = await fetch(`${BASE_URL}/settings/brand`, {
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch brand config');
  return response.json();
}

export async function updateBrandConfig(config) {
  const response = await fetch(`${BASE_URL}/settings/brand`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(config),
  });
  if (!response.ok) throw new Error('Failed to update brand config');
  return response.json();
}

// ═══════════════════════════════════════════════════════════════════════════
// BACKUP & SYNC
// ═══════════════════════════════════════════════════════════════════════════
export async function exportBackup() {
  const response = await fetch(`${BASE_URL}/backup/export`, {
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Failed to export backup');
  return response.blob(); // Returns file blob
}

export async function importBackup(file) {
  const formData = new FormData();
  formData.append('backup', file);

  const response = await fetch(`${BASE_URL}/backup/import`, {
    method: 'POST',
    headers: { 'Authorization': getHeaders().Authorization },
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to import backup');
  return response.json();
}

// ═══════════════════════════════════════════════════════════════════════════
// ANALYTICS & REPORTS
// ═══════════════════════════════════════════════════════════════════════════
export async function getAnalytics() {
  const response = await fetch(`${BASE_URL}/analytics`, {
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch analytics');
  return response.json();
}

export async function generateReport(format = 'pdf') {
  const response = await fetch(`${BASE_URL}/reports/generate?format=${format}`, {
    headers: getHeaders(),
  });
  if (!response.ok) throw new Error('Failed to generate report');
  return response.blob();
}

// ═══════════════════════════════════════════════════════════════════════════
// ERROR HANDLING
// ═══════════════════════════════════════════════════════════════════════════
export class APIError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'APIError';
    this.status = status;
  }
}

/**
 * Usage in Components:
 * 
 * import * as api from './utils/api';
 * 
 * async function loadLoans() {
 *   try {
 *     const loans = await api.getLoans();
 *     setRegs(loans);
 *   } catch (error) {
 *     console.error('Failed to load loans:', error);
 *     showToast('Failed to load loans');
 *   }
 * }
 */
