import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Proactively unregister any legacy Workbox PWA Service Worker & clear stale CacheStorage
function cleanupLegacyAdminCache() {
  if (typeof window === 'undefined') return;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (const reg of regs) reg.unregister().catch(() => {});
      })
      .catch(() => {});
  }
  if ('caches' in window) {
    window.caches
      .keys()
      .then((keys) => {
        for (const k of keys) window.caches.delete(k).catch(() => {});
      })
      .catch(() => {});
  }
}

// Detect newly deployed admin bundle via /admin/asset-manifest.json and reload cleanly once
function checkAdminBundleVersion() {
  if (typeof window === 'undefined') return;
  const KEY = 'vanblog_admin_bundle_entry';
  const RELOAD_GUARD = 'vanblog_admin_reloaded_once';
  fetch(`/admin/asset-manifest.json?_t=${Date.now()}`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((manifest) => {
      const entry = manifest?.['main.js'];
      if (!entry) return;
      const prev = window.sessionStorage.getItem(KEY);
      if (prev && prev !== entry && !window.sessionStorage.getItem(RELOAD_GUARD)) {
        window.sessionStorage.setItem(KEY, entry);
        window.sessionStorage.setItem(RELOAD_GUARD, '1');
        window.location.reload();
      } else {
        window.sessionStorage.setItem(KEY, entry);
      }
    })
    .catch(() => {});
}

cleanupLegacyAdminCache();
checkAdminBundleVersion();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
