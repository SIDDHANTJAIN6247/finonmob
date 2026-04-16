import { useEffect, useCallback } from 'react';

const INACTIVITY_MINUTES = 10;

export function useInactivity(isLoggedIn, onLogout) {
  useEffect(() => {
    if (!isLoggedIn) return;

    let inactivityLeft = INACTIVITY_MINUTES * 60;
    let inactivityTimer = null;

    const updateInactivityBar = () => {
      const bar = document.getElementById('inactivity-bar');
      if (!bar) return;
      const pct = (inactivityLeft / (INACTIVITY_MINUTES * 60)) * 100;
      bar.style.width = pct + '%';
      bar.style.background = pct > 50 ? 'var(--accent)' : pct > 20 ? '#d97706' : '#dc2626';
      bar.style.height = '3px';
      bar.style.transition = 'width 500ms linear';
    };

    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityLeft = INACTIVITY_MINUTES * 60;
      updateInactivityBar();
      inactivityTimer = setTimeout(() => {
        if (isLoggedIn) {
          console.log('Session expired due to inactivity');
          onLogout();
        }
      }, INACTIVITY_MINUTES * 60 * 1000);
    };

    const startInactivityCountdown = () => {
      setInterval(() => {
        if (!isLoggedIn) return;
        inactivityLeft = Math.max(0, inactivityLeft - 1);
        updateInactivityBar();
      }, 1000);
    };

    // Event listeners for activity
    const activityEvents = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    const handleActivity = () => {
      if (isLoggedIn) resetInactivityTimer();
    };

    activityEvents.forEach(evt => {
      document.addEventListener(evt, handleActivity, { passive: true });
    });

    resetInactivityTimer();
    startInactivityCountdown();

    return () => {
      clearTimeout(inactivityTimer);
      activityEvents.forEach(evt => {
        document.removeEventListener(evt, handleActivity);
      });
    };
  }, [isLoggedIn, onLogout]);
}