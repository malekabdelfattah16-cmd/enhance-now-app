import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import {inject} from '@vercel/analytics';
import App from './App.tsx';
import './index.css';

// Initialize Vercel Analytics
inject();

// Register Service Worker for web PWA only (skip on Electron file:// and Capacitor Android APK)
if (
  'serviceWorker' in navigator &&
  window.location.protocol.startsWith('http') &&
  !Capacitor.isNativePlatform()
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
