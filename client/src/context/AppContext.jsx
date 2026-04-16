import React, { createContext, useState, useCallback, useEffect } from 'react'
import {
  loadRegs as loadRegsFromStorage,
  saveRegs as saveRegsToStorage,
  addOrUpdateReg,
  deleteReg as deleteRegFromArray,
  findReg,
  getBranding,
  setBranding,
  STORAGE_KEY
} from '../lib/functions'

export const AppContext = createContext()

export function AppContextProvider({ children }) {
  const [regs, setRegs] = useState([])
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentRole, setCurrentRole] = useState('admin')
  const [currentView, setCurrentView] = useState('home')
  const [selectedReg, setSelectedReg] = useState(null)
  const [brandConfig, setBrandConfig] = useState(getBranding())
  const [darkMode, setDarkMode] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  // Load regs from localStorage on mount
  useEffect(() => {
    const loaded = loadRegsFromStorage()
    setRegs(loaded)
  }, [])

  // Sync regs to localStorage whenever they change
  useEffect(() => {
    if (regs.length > 0 || isLoggedIn) {
      saveRegsToStorage(regs)
    }
  }, [regs])

  // Apply dark mode to HTML element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark-mode')
    } else {
      document.documentElement.classList.remove('dark-mode')
    }
  }, [darkMode])

  const saveReg = useCallback((reg) => {
    setRegs(prevRegs => {
      const updated = addOrUpdateReg([...prevRegs], reg)
      saveRegsToStorage(updated)
      return updated
    })
  }, [])

  const deleteReg = useCallback((regNo) => {
    setRegs(prevRegs => {
      const updated = deleteRegFromArray(prevRegs, regNo)
      saveRegsToStorage(updated)
      return updated
    })
  }, [])

  const getReg = useCallback((regNo) => {
    return findReg(regs, regNo)
  }, [regs])

  const showToast = useCallback((msg) => {
    setToastMessage(msg)
    const timer = setTimeout(() => setToastMessage(''), 2800)
    return () => clearTimeout(timer)
  }, [])

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => !prev)
  }, [])

  const updateBrandConfig = useCallback((config) => {
    setBrandConfig(config)
    setBranding(config)
  }, [])

  const logout = useCallback(() => {
    setIsLoggedIn(false)
    setCurrentRole('admin')
    setCurrentView('home')
    setSelectedReg(null)
  }, [])

  return (
    <AppContext.Provider
      value={{
        regs,
        setRegs,
        isLoggedIn,
        setIsLoggedIn,
        currentRole,
        setCurrentRole,
        currentView,
        setCurrentView,
        selectedReg,
        setSelectedReg,
        brandConfig,
        updateBrandConfig,
        darkMode,
        toggleDarkMode,
        toastMessage,
        showToast,
        saveReg,
        deleteReg,
        getReg,
        logout
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
