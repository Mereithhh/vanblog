// Cloudflare Pages advanced-mode worker for the overseas mirror of vanblog.mereith.com.
// Mirrors docs/nginx.conf: cache headers, marketplace CORS, OTA redirects and real 404s for files.
// Keep both files in sync when changing routes or cache policy.

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Cloudflare-CDN-Cache-Control': 'no-store',
  Pragma: 'no-cache',
};
const SHORT = { 'Cache-Control': 'public, max-age=60, must-revalidate' };
const IMMUTABLE = { 'Cache-Control': 'public, max-age=31536000, immutable' };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};
const RELEASES = 'https://github.com/Mereithhh/vanblog/releases';
const OTA_PACKAGE = /^\/ota\/vanblog-ota-(v[0-9]+\.[0-9]+\.[0-9]+)\.tar\.gz$/;
// Pages can redirect a .html file to its extensionless URL. Only these embeds
// may return HTML under /assets/; a missing image must still be a real 404.
const THEME_PREVIEW = /^\/assets\/themes\/(?:pixel-transit|vinyl-room|photo-journal|paper-harbor|star-atlas|film-arc|airmail)(?:\.html)?$/;
const MARKETPLACE_JSON = new Set(['/marketplace/themes.json', '/marketplace/plugins.json']);

function redirect(location) {
  return new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store' } });
}

function notFound(extra = {}) {
  return new Response('Not Found', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', ...NO_STORE, ...extra },
  });
}

function policyFor(path) {
  if (path === '/build-meta.json') return { headers: NO_STORE, fileOnly: true };
  if (MARKETPLACE_JSON.has(path)) return { headers: { ...CORS, ...SHORT }, fileOnly: true };
  if (path.startsWith('/marketplace/')) return { headers: { ...CORS, ...NO_STORE }, fileOnly: false };
  if (THEME_PREVIEW.test(path)) return { headers: SHORT, fileOnly: false };
  if (path.startsWith('/assets/v2/') || path.startsWith('/assets/themes/')) return { headers: SHORT, fileOnly: true };
  if (path.startsWith('/assets/')) return { headers: IMMUTABLE, fileOnly: true };
  return { headers: { ...NO_STORE, Expires: '0' }, fileOnly: false };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Never return the SPA as a successful update check or a downloaded package.
    if (path === '/ota/manifest.json') return redirect(`${RELEASES}/latest/download/ota-manifest.json`);
    const ota = path.match(OTA_PACKAGE);
    if (ota) return redirect(`${RELEASES}/download/${ota[1]}/vanblog-ota-${ota[1]}.tar.gz`);
    if (path.startsWith('/ota/')) return notFound();

    const policy = policyFor(path);
    if (request.method === 'OPTIONS' && path.startsWith('/marketplace/')) {
      return new Response(null, { status: 204, headers: CORS });
    }

    const asset = await env.ASSETS.fetch(request);
    const isHtml = (asset.headers.get('Content-Type') || '').includes('text/html');
    // Pages falls back to index.html for unknown paths; files must 404 like nginx `try_files $uri =404`.
    if (policy.fileOnly && isHtml) return notFound();

    const response = new Response(asset.body, asset);
    for (const [key, value] of Object.entries(policy.headers)) response.headers.set(key, value);
    return response;
  },
};
