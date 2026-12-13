import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Detect newly deployed docs build on load or tab focus so users never need hard refresh
function setupDocsVersionWatcher() {
  if (typeof window === 'undefined') return;
  const BUILD_KEY = 'vb_docs_build_id';
  const GUARD_KEY = 'vb_docs_build_reloaded_ts';

  const check = () => {
    fetch(`/build-meta.json?_t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((meta) => {
        const nextId = meta?.buildId;
        if (!nextId) return;
        const prev = window.sessionStorage.getItem(BUILD_KEY);
        window.sessionStorage.setItem(BUILD_KEY, nextId);
        if (prev && prev !== nextId) {
          const last = Number(window.sessionStorage.getItem(GUARD_KEY) || '0');
          if (Date.now() - last > 15000) {
            window.sessionStorage.setItem(GUARD_KEY, String(Date.now()));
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

setupDocsVersionWatcher();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
