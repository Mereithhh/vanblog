import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import express from 'express';
import request from 'supertest';
import {
  applyStaticFileHeaders,
  guardUploadStatic,
  normalizeStaticPathname,
  UPLOAD_STATIC_CSP,
} from './staticServe';

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

describe('upload static serving', () => {
  let tmp: string;
  let app: express.Express;
  let mountedApp: express.Express;

  beforeAll(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-static-'));
    fs.mkdirSync(path.join(tmp, 'img'));
    fs.mkdirSync(path.join(tmp, 'tmp'));
    fs.mkdirSync(path.join(tmp, 'backups'));
    fs.mkdirSync(path.join(tmp, 'export'));
    fs.mkdirSync(path.join(tmp, '.attachments'));
    fs.mkdirSync(path.join(tmp, 'customPage', 'door'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'img', 'cover.png'), PNG_1X1);
    fs.writeFileSync(path.join(tmp, 'backups', 'auto-backup-2026-12-15.json'), '{"secret":"leak"}');
    fs.writeFileSync(path.join(tmp, 'export', 'all.json'), '{"secret":"leak"}');
    fs.writeFileSync(path.join(tmp, '.attachments', 'private.txt'), 'secret-attachment');
    fs.writeFileSync(path.join(tmp, 'demo-v1-notice.js'), 'console.log("demo-notice");');
    fs.writeFileSync(path.join(tmp, '.env'), 'SECRET_KEY=1');
    fs.writeFileSync(path.join(tmp, 'img', 'old.html'), '<html><body>marker-html</body></html>');
    fs.writeFileSync(
      path.join(tmp, 'img', 'old.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>',
    );
    fs.writeFileSync(path.join(tmp, 'customPage', 'door', 'index.html'), '<html>page</html>');

    // Scenario 1: global guard + /static express.static mount.
    app = express();
    app.use(guardUploadStatic as express.RequestHandler);
    app.use(
      '/static',
      express.static(tmp, {
        dotfiles: 'ignore',
        setHeaders: applyStaticFileHeaders,
      }),
    );

    // Scenario 2: production main.ts wiring (/static prefix guard + /static express.static).
    mountedApp = express();
    mountedApp.use('/static', guardUploadStatic as express.RequestHandler);
    mountedApp.use(
      '/static',
      express.static(tmp, {
        dotfiles: 'ignore',
        setHeaders: applyStaticFileHeaders,
      }),
    );
  });

  afterAll(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('normalizes valid static paths and rejects traversal, backslashes, and bad encoding', () => {
    expect(normalizeStaticPathname('/static/img/cover.png')).toBe('/static/img/cover.png');
    expect(normalizeStaticPathname('/static//backups/file.json')).toBe('/static/backups/file.json');
    expect(normalizeStaticPathname('/static/./backups/file.json')).toBe('/static/backups/file.json');
    expect(normalizeStaticPathname('/static/%2e/backups/file.json')).toBe('/static/backups/file.json');
    expect(normalizeStaticPathname('/static/%2Fbackups/file.json')).toBe('/static/backups/file.json');
    expect(normalizeStaticPathname('/static/img/../backups/file.json')).toBeNull();
    expect(normalizeStaticPathname('/static/%5cbackups/file.json')).toBeNull();
    expect(normalizeStaticPathname('/static//backups/%E0%A4%A')).toBeNull();
    expect(normalizeStaticPathname('/static/img/a%00.png')).toBeNull();
  });

  it('serves a real image with an image type and nosniff', async () => {
    for (const target of [app, mountedApp]) {
      const res = await request(target).get('/static/img/cover.png').expect(200);
      expect(res.headers['content-type']).toMatch(/image\/png/);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-security-policy']).toBe(UPLOAD_STATIC_CSP);
      expect(res.body.equals(PNG_1X1)).toBe(true);
    }
  });

  it('does not serve html or svg from the image directory, even with non-normalized paths', async () => {
    const bypassUrls = [
      '/static/img/old.html',
      '/static/img/old.svg',
      '/static/img/nested/old.html',
      '/static//img/old.html',
      '/static/./img/old.html',
      '/static/%2e/img/old.svg',
      '/static/%2Fimg/old.svg',
      '/static/customPage/../img/old.html',
    ];
    for (const target of [app, mountedApp]) {
      for (const url of bypassUrls) {
        const res = await request(target).get(url);
        expect(res.status).toBe(404);
        expect(String(res.headers['content-type'] || '')).not.toMatch(/text\/html|image\/svg/);
        expect(res.text).not.toContain('marker-html');
        expect(res.headers['x-content-type-options']).toBe('nosniff');
      }
    }
  });

  it('never serves private backups, exports, attachments, or dotfiles via any path variant', async () => {
    const blockedUrls = [
      '/static/backups/auto-backup-2026-12-15.json',
      '/static/%62ackups/auto-backup-2026-12-15.json',
      '/static/BACKUPS/auto-backup-2026-12-15.json',
      '/static//backups/auto-backup-2026-12-15.json',
      '/static///backups/auto-backup-2026-12-15.json',
      '/static/./backups/auto-backup-2026-12-15.json',
      '/static/%2e/backups/auto-backup-2026-12-15.json',
      '/static/%2E/backups/auto-backup-2026-12-15.json',
      '/static/%2Fbackups/auto-backup-2026-12-15.json',
      '/static/%2fbackups/auto-backup-2026-12-15.json',
      '/static/backups%2fauto-backup-2026-12-15.json',
      '/static/img/../backups/auto-backup-2026-12-15.json',
      '/static/customPage/../backups/auto-backup-2026-12-15.json',
      '/static/%5cbackups/auto-backup-2026-12-15.json',
      '/static//backups/%E0%A4%A',
      '/static/export/all.json',
      '/static//export/all.json',
      '/static/./export/all.json',
      '/static/%2e/export/all.json',
      '/static/%2Fexport/all.json',
      '/static/.attachments/private.txt',
      '/static//.attachments/private.txt',
      '/static/./.attachments/private.txt',
      '/static/.env',
      '/static//.env',
      '/%73tatic/backups/auto-backup-2026-12-15.json',
    ];
    for (const target of [app, mountedApp]) {
      for (const url of blockedUrls) {
        const res = await request(target).get(url);
        expect(res.status).toBe(404);
        expect(res.text).not.toContain('leak');
        expect(res.text).not.toContain('secret-attachment');
        expect(res.text).not.toContain('SECRET_KEY');
        expect(res.headers['x-content-type-options']).toBe('nosniff');
      }
    }
  });

  it('still serves custom page html and existing public root assets (e.g. demo scripts)', async () => {
    for (const target of [app, mountedApp]) {
      const res = await request(target).get('/static/customPage/door/index.html').expect(200);
      expect(res.text).toContain('page');

      const redir = await request(target).get('/static/customPage/door').expect(301);
      expect(redir.headers.location).toMatch(/\/static\/customPage\/door\/$/);

      const demoJs = await request(target).get('/static/demo-v1-notice.js').expect(200);
      expect(demoJs.text).toContain('demo-notice');
      expect(demoJs.headers['x-content-type-options']).toBe('nosniff');
    }
  });
});

describe('static templates', () => {
  const repoRoot = path.resolve(__dirname, '../../../..');

  it('asks the proxy to mark /static image paths as nosniff', () => {
    for (const name of ['CaddyfileTemplate', 'CaddyfileTemplateLocal']) {
      const text = fs.readFileSync(path.join(repoRoot, name), 'utf8');
      const imgAt = text.indexOf('handle /static/img/*');
      const tmpAt = text.indexOf('handle /static/tmp/*');
      expect(imgAt).toBeGreaterThan(-1);
      expect(tmpAt).toBeGreaterThan(-1);
      const imgBlock = text.slice(imgAt, imgAt + 280);
      const tmpBlock = text.slice(tmpAt, tmpAt + 280);
      expect(imgBlock).toMatch(/X-Content-Type-Options nosniff/);
      expect(imgBlock).toMatch(/sandbox/);
      expect(tmpBlock).toMatch(/X-Content-Type-Options nosniff/);
    }
    const raw = fs.readFileSync(path.join(repoRoot, 'caddyTemplate.json'), 'utf8');
    const parsed = JSON.parse(raw);
    const routes = parsed.apps.http.servers.srv0.routes as any[];
    const img = routes.find((route) => route.match?.[0]?.path?.includes('/static/img/*'));
    expect(JSON.stringify(img)).toMatch(/nosniff/);
    expect(JSON.stringify(img)).toMatch(/sandbox/);
  });
});
