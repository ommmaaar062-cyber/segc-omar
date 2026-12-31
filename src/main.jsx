import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { migrateLocalStorage } from './catalog-migration.js';
import './styles.css';

// Stale-chunk recovery: if this page came from a previous release and its
// hashed lazy chunks no longer exist on the server, reload once to pick up
// the current index.html instead of showing a broken/blank screen.
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  try {
    const last = Number(sessionStorage.getItem('segc-chunk-reloaded-at') || 0);
    if (Date.now() - last < 15000) return;
    sessionStorage.setItem('segc-chunk-reloaded-at', String(Date.now()));
  } catch { /* still reload below */ }
  window.location.reload();
});

// v2.0 catalog migration (once, with backup) before any db load.
migrateLocalStorage();

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>
);
