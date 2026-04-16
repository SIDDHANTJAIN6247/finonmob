// ============================================
// BROWSER STORAGE - QUICK REFERENCE GUIDE
// ============================================

import { 
  saveToLocalStorage, 
  getFromLocalStorage,
  saveToSessionStorage,
  getFromSessionStorage,
  STORAGE_KEYS
} from '../utils/storage';

/**
 * EXAMPLE 1: Save & Load User Preferences
 */
const saveUserPreferences = () => {
  const prefs = {
    currency: 'INR',
    language: 'en',
    reportFormat: 'detailed'
  };
  saveToLocalStorage(STORAGE_KEYS.BRAND_CONFIG, prefs);
};

const loadUserPreferences = () => {
  const prefs = getFromLocalStorage(STORAGE_KEYS.BRAND_CONFIG, {});
  return prefs;
};

/**
 * EXAMPLE 2: Save Form Draft (session-based)
 */
const saveLoanFormDraft = (formData) => {
  // Saves temporarily, clears when browser closes
  saveToSessionStorage(STORAGE_KEYS.SESSION_FORM_DRAFT, formData);
};

const getLoanFormDraft = () => {
  return getFromSessionStorage(STORAGE_KEYS.SESSION_FORM_DRAFT, null);
};

/**
 * EXAMPLE 3: Save Search Filters
 */
const saveSearchFilters = (filters) => {
  saveToLocalStorage(STORAGE_KEYS.SAVED_VIEWS, {
    lastActive: new Date().toISOString(),
    filters: filters,
    name: 'Quick Filter'
  });
};

/**
 * EXAMPLE 4: Use in React Component
 */
import React, { useState, useEffect } from 'react';

export function MyComponent() {
  const [data, setData] = useState(null);

  useEffect(() => {
    // Load from storage on mount
    const savedData = getFromLocalStorage('my_data', null);
    if (savedData) {
      setData(savedData);
    }
  }, []);

  const handleSave = (newData) => {
    // Save when data changes
    saveToLocalStorage('my_data', newData);
    setData(newData);
  };

  return (
    <div>
      <button onClick={() => handleSave({ id: 1, name: 'Test' })}>
        Save Data
      </button>
      <p>Data: {JSON.stringify(data)}</p>
    </div>
  );
}

/**
 * STORAGE LIMITS
 * ============
 * 
 * localStorage:
 * - Persists until explicitly cleared
 * - ~5-10MB per origin (domain)
 * - Survives browser restart
 * - Available through: localStorage API
 * 
 * sessionStorage:
 * - Clears when tab/browser closes
 * - ~5-10MB per origin
 * - Good for temporary form data
 * - Per-tab (not shared across tabs)
 * 
 * IndexedDB (future enhancement):
 * - Much larger capacity (hundreds of MB)
 * - Better for complex data structures
 * - Asynchronous operations
 */

/**
 * BEST PRACTICES
 * ==============
 * 
 * 1. Use the STORAGE_KEYS constants for consistency
 * 2. Always provide a defaultValue when retrieving
 * 3. Try-catch around JSON.parse if needed
 * 4. Use sessionStorage for temporary UI state
 * 5. Use localStorage for user preferences/settings
 * 6. Periodically clean up unused storage keys
 * 7. Monitor storage usage (check Settings > Storage)
 * 8. Export data regularly as backup
 */

/**
 * TROUBLESHOOTING
 * ===============
 * 
 * "QuotaExceededError": Storage limit reached
 *   → Check Settings > Browser Storage
 *   → Clear unused items
 *   → Consider compressing data
 * 
 * Data not persisting:
 *   → Check if using sessionStorage (clears on tab close)
 *   → Verify localStorage is not disabled in browser
 *   → Check browser's private/incognito mode (limited storage)
 * 
 * To clear everything:
 *   → Go to Settings > Browser Storage > 🗑️ Clear All
 *   → Or: localStorage.clear() in console
 */
