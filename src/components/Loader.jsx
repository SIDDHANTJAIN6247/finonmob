import React, { useEffect, useState } from 'react';
import { useApp } from '../hooks/useApp';

export function Loader({ isVisible, message = 'Loading...' }) {
  const { brandConfig } = useApp();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isVisible) return;

    const interval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 30, 90));
    }, 300);

    return () => clearInterval(interval);
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div className="loader-screen">
      <div className="loader-grid"></div>
      <div className="loader-orb loader-orb-1"></div>
      <div className="loader-orb loader-orb-2"></div>
      <div className="loader-scan"></div>
      <div className="loader-corner lc-tl"></div>
      <div className="loader-corner lc-tr"></div>
      <div className="loader-corner lc-bl"></div>
      <div className="loader-corner lc-br"></div>
      <div className="loader-center">
        <div className="loader-logo-ring">
          <div className="loader-ring loader-ring-1"></div>
          <div className="loader-ring loader-ring-2"></div>
          <div className="loader-ring loader-ring-3"></div>
          <img 
            className="loader-logo-img" 
            src={brandConfig?.logoData || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect fill="%232563eb" width="100" height="100" rx="10"/%3E%3C/svg%3E'}
            alt="Logo"
          />
        </div>
        <div>
          <div className="loader-firm">{brandConfig?.firmName || 'FINONMOB'}</div>
          <div className="loader-sub">Finance Management System</div>
        </div>
        <div className="loader-progress-wrap">
          <div className="loader-progress-track">
            <div className="loader-progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <div className="loader-progress-glow"></div>
          <div className="loader-status">{message}</div>
        </div>
      </div>
    </div>
  );
}
