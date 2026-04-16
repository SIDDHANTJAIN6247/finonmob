import React, { useState, useCallback, useEffect } from 'react'
import { useApp } from '../hooks/useApp'
import { getCredentials, checkLockout, recordFailedAttempt, clearLockout, getLockoutTimeRemaining, normalizeText } from '../lib/functions'

export default function Login() {
  const { setIsLoggedIn, setCurrentRole, showToast } = useApp()
  const [firmName, setFirmName] = useState('')
  const [password, setPassword] = useState('')
  const [selectedRole, setSelectedRole] = useState('admin')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [lockoutTimeLeft, setLockoutTimeLeft] = useState(null)

  useEffect(() => {
    // Check lockout status
    if (checkLockout()) {
      setLockoutTimeLeft(getLockoutTimeRemaining())
      const timer = setInterval(() => {
        const timeLeft = getLockoutTimeRemaining()
        if (!timeLeft) {
          setLockoutTimeLeft(null)
          clearInterval(timer)
        } else {
          setLockoutTimeLeft(timeLeft)
        }
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [])

  const handleLogin = useCallback(async () => {
    setError('')
    setLoading(true)

    // Check lockout
    if (checkLockout()) {
      showToast('🔒 Too many failed attempts. Please try again later.')
      setLoading(false)
      return
    }

    // Validation
    if (!firmName.trim()) {
      setError('Please enter firm name')
      setLoading(false)
      return
    }
    if (!password) {
      setError('Please enter password')
      setLoading(false)
      return
    }

    // Check credentials
    const creds = getCredentials()
    const firmMatches = normalizeText(firmName) === normalizeText(creds.firm)
    const passwordMatches = password === creds.pass

    if (!firmMatches || !passwordMatches) {
      const result = recordFailedAttempt()
      if (result.locked) {
        setError('Too many failed attempts. Locked for 5 minutes.')
        setLockoutTimeLeft('5:00')
      } else {
        setError(`Invalid credentials. (${5 - result.count} attempts remaining)`)
      }
      setLoading(false)
      return
    }

    // Success
    setIsLoggedIn(true)
    setCurrentRole(selectedRole)
    showToast(`Welcome! Logged in as ${selectedRole}.`)
    setLoading(false)
  }, [firmName, password, selectedRole, setIsLoggedIn, setCurrentRole, showToast])

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleLogin()
    }
  }

  return (
    <div id="login-wrap" className="login-wrap">
      <div className="lcard">
        <div className="llogo">
          <div className="llogo-ic">🚗</div>
          <div>
            <h1 className="llogo-h1">AutoFinance</h1>
            <small className="llogo-small">MANAGEMENT SYSTEM</small>
          </div>
        </div>

        <h2 className="ltitle">Welcome Back</h2>
        <p className="lsub">Sign in to access your dashboard</p>

        {lockoutTimeLeft && (
          <div className="lockout-banner">
            🔒 Too many failed attempts. Try again in {lockoutTimeLeft}
          </div>
        )}

        <div className="field">
          <label>Firm Name</label>
          <input
            type="text"
            placeholder="Enter firm name"
            value={firmName}
            onChange={(e) => setFirmName(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={lockoutTimeLeft !== null}
          />
        </div>

        <div className="field">
          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={lockoutTimeLeft !== null}
          />
        </div>

        <div className="field">
          <label>Login As</label>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            disabled={lockoutTimeLeft !== null}
          >
            <option value="admin">Admin (Full Access)</option>
            <option value="operator">Operator (Edit Payments)</option>
            <option value="view">View Only</option>
          </select>
        </div>

        {error && (
          <div className="err-msg">{error}</div>
        )}

        <button
          className="btn-primary"
          onClick={handleLogin}
          disabled={loading || lockoutTimeLeft !== null}
        >
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </div>
    </div>
  )
}
