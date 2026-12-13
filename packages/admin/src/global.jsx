/**
 * Admin Runtime Cache Guard:
 * 1. Permanently disables and unregisters legacy Workbox/PWA Service Workers & CacheStorage
 *    so users upgrading from older VanBlog releases never get stuck on stale admin bundles.
 * 2. Checks `/admin/asset-manifest.json` with `cache: 'no-store'` on startup; if a newer
 *    `umi.<hash>.js` bundle is deployed on the server, performs a single guarded cache-busting reload.
 * 3. Auto-recovers from webpack `ChunkLoadError` when switching routes right after an upgrade.
 */

const RELOAD_GUARD_KEY = 'vanblog_admin_bundle_reloaded_for';

async function clearLegacySwAndCaches() {
  try {
    if ('serviceWorker' in navigator) {
      const { serviceWorker } = navigator;
      if (typeof serviceWorker.getRegistrations === 'function') {
        const regs = await serviceWorker.getRegistrations();
        await Promise.all(regs.map((sw) => sw.unregister().catch(() => false)));
      } else if (typeof serviceWorker.getRegistration === 'function') {
        const reg = await serviceWorker.getRegistration();
        if (reg) await reg.unregister().catch(() => false);
      }
    }
  } catch {
    // ignore
  }
  try {
    if (window.caches && typeof window.caches.keys === 'function') {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
    }
  } catch {
    // ignore
  }
}

function getLoadedUmiBundle() {
  try {
    const scripts = Array.from(document.querySelectorAll('script[src]'));
    for (const s of scripts) {
      const src = s.getAttribute('src') || '';
      if (/\/umi(\.[a-f0-9]+)?\.js(\?|$)/i.test(src)) {
        return src.split('?')[0];
      }
    }
  } catch {
    // ignore
  }
  return '';
}

function triggerGuardedReload(targetKey) {
  try {
    if (!targetKey) return;
    if (window.sessionStorage.getItem(RELOAD_GUARD_KEY) === targetKey) {
      return;
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, targetKey);
  } catch {
    // ignore storage restriction
  }
  clearLegacySwAndCaches().finally(() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('_v', String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      window.location.reload();
    }
  });
}

async function checkFreshAdminBundle() {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') return;
  const loaded = getLoadedUmiBundle();
  if (!loaded) return;
  try {
    const res = await fetch(`/admin/asset-manifest.json?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return;
    const manifest = await res.json();
    const latest = (manifest?.['/umi.js'] || manifest?.['umi.js'] || '').split('?')[0];
    if (latest && latest !== loaded) {
      triggerGuardedReload(latest);
    }
  } catch {
    // offline or dev proxy
  }
}

function isChunkLoadError(err) {
  const msg = String(err?.message || err?.reason?.message || err || '');
  return (
    err?.name === 'ChunkLoadError' ||
    /Loading chunk [\w-]+ failed|Failed to fetch dynamically imported module|CSS_CHUNK_LOAD_FAILED/i.test(
      msg,
    )
  );
}

if (typeof window !== 'undefined') {
  clearLegacySwAndCaches();
  checkFreshAdminBundle();

  // Clean temporary cache-buster param from URL bar after auto-reload
  try {
    const curUrl = new URL(window.location.href);
    if (curUrl.searchParams.has('_v')) {
      curUrl.searchParams.delete('_v');
      window.history.replaceState(null, '', curUrl.pathname + curUrl.search + curUrl.hash);
    }
  } catch {
    // ignore
  }

  window.addEventListener('error', (event) => {
    if (isChunkLoadError(event?.error || event?.message)) {
      triggerGuardedReload(`chunk-${Date.now().toString().slice(0, -4)}`);
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadError(event?.reason)) {
      triggerGuardedReload(`chunk-${Date.now().toString().slice(0, -4)}`);
    }
  });
}
