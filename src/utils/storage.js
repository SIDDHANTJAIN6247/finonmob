/**
 * Browser Storage Manager
 * Handles localStorage and sessionStorage with encryption/compression support
 */

// Storage keys
export const STORAGE_KEYS = {
  // Long-term storage (survives browser restart)
  REGS: 'af_regs_v3',                    // Loan registrations
  BRAND_CONFIG: 'af_brand_v1',           // Company branding
  DARK_MODE: 'af_dark_mode',             // Theme preference
  SAVED_VIEWS: 'af_saved_view_v1',       // Saved filters
  BACKUP_URL: 'af_backup_url',           // Backup URL
  CUSTOM_FORMULAS: 'af_custom_formulas', // Custom calculation formulas
  REMINDER_SETTINGS: 'af_reminder_settings', // Reminder preferences
  
  // Session storage (temporary, clears on browser close)
  SESSION_FORM_DRAFT: 'af_session_draft_form',
  SESSION_EDIT_LOAN: 'af_session_edit_loan',
  SESSION_SEARCH_FILTERS: 'af_session_search_filters',
};

/**
 * Save data to localStorage (persistent)
 * @param {string} key - Storage key
 * @param {any} data - Data to store
 * @returns {boolean} - Success status
 */
export function saveToLocalStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error(`Failed to save to localStorage (${key}):`, e);
    return false;
  }
}

/**
 * Load data from localStorage
 * @param {string} key - Storage key
 * @param {any} defaultValue - Default value if not found
 * @returns {any} - Retrieved data
 */
export function getFromLocalStorage(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error(`Failed to load from localStorage (${key}):`, e);
    return defaultValue;
  }
}

/**
 * Clear specific localStorage item
 * @param {string} key - Storage key
 */
export function clearLocalStorageItem(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (e) {
    console.error(`Failed to clear localStorage (${key}):`, e);
    return false;
  }
}

/**
 * Clear all localStorage data
 */
export function clearAllLocalStorage() {
  try {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
    return true;
  } catch (e) {
    console.error('Failed to clear all localStorage:', e);
    return false;
  }
}

/**
 * Save temporary session data
 * @param {string} key - Storage key
 * @param {any} data - Data to store temporarily
 */
export function saveToSessionStorage(key, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error(`Failed to save to sessionStorage (${key}):`, e);
    return false;
  }
}

/**
 * Load temporary session data
 * @param {string} key - Storage key
 * @param {any} defaultValue - Default value if not found
 */
export function getFromSessionStorage(key, defaultValue = null) {
  try {
    const item = sessionStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error(`Failed to load from sessionStorage (${key}):`, e);
    return defaultValue;
  }
}

/**
 * Clear session storage item
 * @param {string} key - Storage key
 */
export function clearSessionStorageItem(key) {
  try {
    sessionStorage.removeItem(key);
    return true;
  } catch (e) {
    console.error(`Failed to clear sessionStorage (${key}):`, e);
    return false;
  }
}

/**
 * Get storage statistics
 * @returns {object} - Storage info
 */
export function getStorageStats() {
  const stats = {
    localStorage: {
      totalItems: localStorage.length,
      items: [],
      totalSize: 0
    },
    sessionStorage: {
      totalItems: sessionStorage.length,
      items: [],
      totalSize: 0
    }
  };

  // Calculate localStorage stats
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const value = localStorage.getItem(key);
    const size = (key.length + value.length) * 2; // Rough estimate in bytes
    stats.localStorage.items.push({ key, size });
    stats.localStorage.totalSize += size;
  }

  // Calculate sessionStorage stats
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    const value = sessionStorage.getItem(key);
    const size = (key.length + value.length) * 2; // Rough estimate in bytes
    stats.sessionStorage.items.push({ key, size });
    stats.sessionStorage.totalSize += size;
  }

  return stats;
}

/**
 * Export all data as JSON
 */
export function exportAllData() {
  const data = {
    timestamp: new Date().toISOString(),
    localStorage: {},
    sessionStorage: {}
  };

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    data.localStorage[key] = localStorage.getItem(key);
  }

  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    data.sessionStorage[key] = sessionStorage.getItem(key);
  }

  return data;
}

/**
 * Import data from JSON
 */
export function importData(dataJson) {
  try {
    const data = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson;
    
    // Import localStorage
    if (data.localStorage) {
      Object.entries(data.localStorage).forEach(([key, value]) => {
        localStorage.setItem(key, value);
      });
    }

    // Import sessionStorage
    if (data.sessionStorage) {
      Object.entries(data.sessionStorage).forEach(([key, value]) => {
        sessionStorage.setItem(key, value);
      });
    }

    return true;
  } catch (e) {
    console.error('Failed to import data:', e);
    return false;
  }
}

/**
 * Format bytes to human readable
 */
export function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
