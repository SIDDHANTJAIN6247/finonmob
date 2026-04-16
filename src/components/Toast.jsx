import React from 'react';
import { useApp } from '../hooks/useApp';

export function Toast() {
  const { toastMessage } = useApp();

  if (!toastMessage) return null;

  return (
    <div className="toast">
      {toastMessage}
    </div>
  );
}
