import React, { createContext, useState, useCallback, useEffect } from 'react';

export const AppContext = createContext();

export function AppContextProvider({ children }) {
  // State Management
  const [regs, setRegs] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentRole, setCurrentRole] = useState('admin'); // admin | operator | view
  const [currentView, setCurrentView] = useState('home');
  const [selectedReg, setSelectedReg] = useState(null);
  const [brandConfig, setBrandConfig] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Load data from localStorage on mount
  useEffect(() => {
    const savedRegs = localStorage.getItem('af_regs_v3');
    if (savedRegs) {
      try {
        setRegs(JSON.parse(savedRegs));
      } catch (e) {
        console.error('Error loading regs:', e);
      }
    }

    const savedBrand = localStorage.getItem('af_brand_v1');
    if (savedBrand) {
      try {
        setBrandConfig(JSON.parse(savedBrand));
      } catch (e) {
        console.error('Error loading brand:', e);
      }
    }

    const savedDarkMode = localStorage.getItem('af_dark_mode');
    if (savedDarkMode === 'true') {
      setDarkMode(true);
      document.documentElement.classList.add('dark-mode');
    }
  }, []);

  // Save regs to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('af_regs_v3', JSON.stringify(regs));
  }, [regs]);

  // Toggle dark mode
  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      const newDarkMode = !prev;
      if (newDarkMode) {
        document.documentElement.classList.add('dark-mode');
        localStorage.setItem('af_dark_mode', 'true');
      } else {
        document.documentElement.classList.remove('dark-mode');
        localStorage.removeItem('af_dark_mode');
      }
      return newDarkMode;
    });
  }, []);

  // Show toast notification
  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  }, []);

  // Add or update a registration
  const saveReg = useCallback((reg) => {
    setRegs(prevRegs => {
      const idx = prevRegs.findIndex(r => r.regNo === reg.regNo);
      if (idx >= 0) {
        const updated = [...prevRegs];
        updated[idx] = reg;
        return updated;
      } else {
        return [...prevRegs, reg];
      }
    });
  }, []);

  // Delete a registration
  const deleteReg = useCallback((regNo) => {
    setRegs(prevRegs => prevRegs.filter(r => r.regNo !== regNo));
  }, []);

  // Find a registration by regNo
  const findReg = useCallback((regNo) => {
    return regs.find(r => r.regNo === regNo);
  }, [regs]);

  const value = {
    // State
    regs,
    isLoggedIn,
    currentRole,
    currentView,
    selectedReg,
    brandConfig,
    darkMode,
    toastMessage,
    showSettingsModal,

    // Actions
    setRegs,
    setIsLoggedIn,
    setCurrentRole,
    setCurrentView,
    setSelectedReg,
    setBrandConfig,
    toggleDarkMode,
    showToast,
    saveReg,
    deleteReg,
    findReg,
    setShowSettingsModal,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
