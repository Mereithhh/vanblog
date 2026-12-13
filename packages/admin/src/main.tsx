import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Detect newly deployed admin bundle via /admin/asset-manifest.json on load & tab focus
function setupAdminBundleWatcher() {
  if (typeof window === 'undefined') return;
  const KEY = 'vanblog_admin_bundle_entry';
  const GUARD_TS = 'vanblog_admin_reloaded_ts';

  const check = () => {
    fetch(`/admin/asset-manifest.json?_t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((manifest) => {
        const entry = manifest?.['main.js'];
        if (!entry) return;
        const prev = window.sessionStorage.getItem(KEY);
        window.sessionStorage.setItem(KEY, entry);
        if (prev && prev !== entry) {
          const last = Number(window.sessionStorage.getItem(GUARD_TS) || '0');
          if (Date.now() - last > 15000) {
            window.sessionStorage.setItem(GUARD_TS, String(Date.now()));
            window.location.reload();
          }
        }
      })
      .catch(() => {});
  };

  check();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}

setupAdminBundleWatcher();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
