import React from 'react'
import { AppContextProvider } from './context/AppContext'
import MainApp from './pages/MainApp'
import './index.css'
import './App.css'

function App() {
  return (
    <div style={{ width: '100%', height: '100vh', background: '#f5f7fa' }}>
      <AppContextProvider>
        <MainApp />
      </AppContextProvider>
    </div>
  )
}

export default App
