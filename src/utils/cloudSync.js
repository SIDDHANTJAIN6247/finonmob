// Google Sheets Cloud Integration Utility
const BACKUP_URL_KEY = 'af_script_url';
const BACKUP_LOG_KEY = 'af_backup_log';
const OFFLINE_QUEUE_KEY = 'af_offline_sync_v1';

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

export async function testBackupConnection(url) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test' }),
    });
    return response.ok;
  } catch (error) {
    console.error('Connection test failed:', error);
    return false;
  }
}

export async function syncToCloud(regs, url) {
  if (!url) {
    console.warn('No backup URL configured');
    return false;
  }

  try {
    const payload = {
      action: 'save',
      regs: regs,
      timestamp: new Date().toISOString(),
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      setBackupLog({
        lastSync: new Date().toISOString(),
        lastStatus: 'ok',
        recordCount: regs.length,
      });
      return true;
    }
    
    setBackupLog({
      lastSync: new Date().toISOString(),
      lastStatus: 'error',
      error: 'Sync failed',
    });
    return false;
  } catch (error) {
    console.error('Cloud sync error:', error);
    setBackupLog({
      lastSync: new Date().toISOString(),
      lastStatus: 'error',
      error: error.message,
    });
    return false;
  }
}

export async function fetchFromCloud(url) {
  if (!url) {
    console.warn('No backup URL configured');
    return null;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'fetch' }),
    });

    if (response.ok) {
      const data = await response.json();
      return data.regs || [];
    }
    return null;
  } catch (error) {
    console.error('Cloud fetch error:', error);
    return null;
  }
}

// Offline Queue Management
export function addToOfflineQueue(action, data) {
  const queue = getOfflineQueue();
  queue.push({
    action,
    data,
    timestamp: new Date().toISOString(),
  });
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

export async function syncOfflineQueue(url) {
  const queue = getOfflineQueue();
  if (queue.length === 0) return true;

  try {
    for (const item of queue) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });

      if (!response.ok) {
        console.error(`Failed to sync: ${item.action}`);
        return false;
      }
    }

    clearOfflineQueue();
    return true;
  } catch (error) {
    console.error('Offline sync failed:', error);
    return false;
  }
}

export function getGoogleAppsScriptTemplate() {
  return `
// AUTOFINANCE - GOOGLE APPS SCRIPT
// Deploy: script.google.com > New Project > Copy code > Deploy > New Deployment > Web App
// Execute as: Your Account | Access: Anyone

const SHEET_NAME = "Loans";

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  if (data.action === "fetch") return fetchData();
  if (data.action === "save") return saveData(data.regs);
  if (data.action === "test") return HtmlService.createHtmlOutput("OK").setMimeType(HtmlService.MimeType.JSON);
  return HtmlService.createHtmlOutput("Unknown action").setMimeType(HtmlService.MimeType.JSON);
}

function fetchData() {
  const sheet = SpreadsheetApp.getActiveSheet();
  const data = sheet.getDataRange().getValues();
  const regs = [];
  
  for(let i = 1; i < data.length; i++) {
    regs.push({
      regNo: data[i][0],
      custName: data[i][1],
      custPhone: data[i][2],
    });
  }
  
  return HtmlService.createHtmlOutput(JSON.stringify({regs})).setMimeType(HtmlService.MimeType.JSON);
}

function saveData(regs) {
  const sheet = SpreadsheetApp.getActiveSheet();
  sheet.clear();
  
  const headers = ["RegNo", "Name", "Phone", "Vehicle", "Amount"];
  sheet.appendRow(headers);
  
  regs.forEach(reg => {
    sheet.appendRow([reg.regNo, reg.custName, reg.custPhone, reg.vehicleMake || "", reg.loanAmount || ""]);
  });
  
  return HtmlService.createHtmlOutput("OK").setMimeType(HtmlService.MimeType.JSON);
}
`;
}
