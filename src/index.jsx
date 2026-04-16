import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppContextProvider } from './context/AppContext';
import App from './App';

console.log('index.jsx loaded');
console.log('Mounting React app...');

const rootElement = document.getElementById('root');
console.log('Root element:', rootElement);

if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <AppContextProvider>
        <App />
      </AppContextProvider>
    </React.StrictMode>
  );
  console.log('React app mounted');
} else {
  console.error('Root element not found!');
}
