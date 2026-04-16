import React, { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp';
import { 
  checkLockout, 
  recordFailedAttempt, 
  clearLockout,
  isBiometricAvailable,
  isBiometricEnabled,
} from '../utils/helpers';
import { authenticateWithBiometric, getBiometricCredentials } from '../utils/biometricAuth';

export function Login() {
  const { setIsLoggedIn, setCurrentRole, showToast, brandConfig } = useApp();
  const [firmName, setFirmName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [error, setError] = useState('');
  const [lockoutMessage, setLockoutMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricRegistered, setBiometricRegistered] = useState(false);

  useEffect(() => {
    // Check biometric availability
    setBiometricAvailable(isBiometricAvailable());
    
    // Check if biometric is registered
    if (isBiometricEnabled() && isBiometricAvailable()) {
      const creds = getBiometricCredentials();
      setBiometricRegistered(!!creds);
    }
  }, []);

  const handleLogin = async (e) => {
    e?.preventDefault();
    setError('');
    setLockoutMessage('');

    // Check if locked out
    const lockout = checkLockout();
    if (lockout && lockout.locked) {
      setLockoutMessage(`🔒 Account locked. Try again in ${lockout.minutesLeft} minute(s).`);
      return;
    }

    // Basic validation
    if (!firmName.trim() || !password.trim()) {
      setError('Please enter firm name and password');
      return;
    }

    setLoading(true);

    try {
      // Simulate authentication (in real app, this would call backend)
      // For now, accept any password that's at least 4 characters
      if (password.length < 4) {
        recordFailedAttempt();
        setError('Invalid credentials');
        return;
      }

      // Success
      localStorage.setItem('af_firm_name', firmName);
      localStorage.setItem('af_role', role);
      setCurrentRole(role);
      setIsLoggedIn(true);
      clearLockout();
      showToast(`Welcome ${firmName}!`);
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    setLoading(true);
    setError('');
    
    try {
      if (!biometricRegistered) {
        setError('No biometric credentials registered. Use password login first.');
        setLoading(false);
        return;
      }

      const result = await authenticateWithBiometric();
      
      // Success
      localStorage.setItem('af_firm_name', result.firmName);
      localStorage.setItem('af_role', result.role);
      setCurrentRole(result.role);
      setIsLoggedIn(true);
      clearLockout();
      showToast(`Welcome back ${result.firmName}!`);
    } catch (err) {
      console.error('Biometric login failed:', err);
      setError('Biometric authentication failed. Please use password login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-wrap">
      <div className="lcard">
        <div className="llogo">
          <div className="llogo-ic">🚗</div>
          <div>
            <h1>{brandConfig?.firmName || 'AutoFinance'}</h1>
            <small>MANAGEMENT SYSTEM</small>
          </div>
        </div>
        <div className="ltitle">Welcome Back</div>
        <div className="lsub">Sign in to access your dashboard</div>

        {lockoutMessage && <div className="lockout-banner" style={{ color: 'var(--red)', padding: '10px', background: '#fee2e2', borderRadius: '8px', marginBottom: '16px' }}>
          {lockoutMessage}
        </div>}

        <div className="field">
          <label>Firm Name</label>
          <input
            value={firmName}
            onChange={(e) => setFirmName(e.target.value)}
            placeholder="Enter firm name"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                document.getElementById('l-pass')?.focus();
              }
            }}
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            id="l-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleLogin();
            }}
          />
        </div>
        <div className="field">
          <label>Login As</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="admin">Admin (Full Access)</option>
            <option value="operator">Operator (Edit Payments)</option>
            <option value="view">View Only</option>
          </select>
        </div>

        <div className="login-actions">
          <button className="btn-primary" onClick={handleLogin} disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
          {biometricAvailable && biometricRegistered && (
            <>
              <div className="login-or">or</div>
              <button 
                className="btn-biometric" 
                onClick={handleBiometricLogin}
                disabled={loading}
              >
                <span>🔐</span><span>Use Fingerprint / Face ID</span>
              </button>
            </>
          )}
        </div>

        {error && <div className="login-err">{error}</div>}
      </div>
    </div>
  );
}
