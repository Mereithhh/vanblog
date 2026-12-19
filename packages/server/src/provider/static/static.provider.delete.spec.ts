import { ForbiddenException } from '@nestjs/common';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { config } from 'src/config';
import { LocalProvider } from './local.provider';
import { PicgoProvider } from './picgo.provider';
import { StaticProvider } from './static.provider';

describe('static file deletion', () => {
  const originalRoot = config.staticPath;
  const local = new LocalProvider();
  let tmp: string;
  let pages: string;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-delete-'));
    config.staticPath = path.join(tmp, 'static');
    pages = path.join(config.staticPath, 'customPage');
    fs.mkdirSync(path.join(pages, 'blog', 'docs'), { recursive: true });
    fs.mkdirSync(path.join(config.staticPath, 'img'));
    fs.writeFileSync(path.join(pages, 'keep.png'), 'keep');
  });

  afterEach(() => {
    config.staticPath = originalRoot;
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  describe.each([LocalProvider, PicgoProvider])('%p', (Provider) => {
    // Deleting a local file doesn't require starting the PicGo driver.
    const provider = Provider.prototype;

    it('allows existing images, including legacy extensions', async () => {
      const file = path.join(config.staticPath, 'img', 'favicon.ico');
      fs.writeFileSync(file, 'icon');
      await provider.deleteFile('favicon.ico', 'img');
      expect(fs.existsSync(file)).toBe(false);
    });

    it('rejects paths outside the selected storage directory', async () => {
      for (const name of [
        '../customPage/keep.png',
        '..\\customPage\\keep.png',
        '/keep.png',
        'C:\\keep.png',
        '',
        '.',
      ]) {
        await expect(provider.deleteFile(name, 'img')).rejects.toThrow(ForbiddenException);
      }
      expect(fs.readFileSync(path.join(pages, 'keep.png'), 'utf8')).toBe('keep');
    });

    it('rejects a symlink in the storage path', async () => {
      fs.symlinkSync(pages, path.join(config.staticPath, 'media'), 'dir');
      await expect(provider.deleteFile('keep.png', 'media')).rejects.toThrow(ForbiddenException);
      expect(fs.existsSync(path.join(pages, 'keep.png'))).toBe(true);
    });
  });

  it.each(['/blog/docs', 'blog/docs'])(
    'deletes only the requested nested page %s',
    async (route) => {
      const provider = new StaticProvider(null, null, local, null, null);
      await provider.deleteCustomPage(route);
      expect(fs.existsSync(path.join(pages, 'blog', 'docs'))).toBe(false);
      expect(fs.existsSync(path.join(pages, 'blog'))).toBe(true);
    },
  );

  it('rejects the page root, absolute paths and parent segments', async () => {
    for (const name of ['', '.', './', '/blog', 'blog/..', '../img', '..\\img']) {
      await expect(local.deleteCustomPageFolder(name)).rejects.toThrow(ForbiddenException);
    }
    expect(fs.existsSync(path.join(pages, 'keep.png'))).toBe(true);
  });

  it('does not traverse directory symlinks for page or individual file deletion', async () => {
    fs.symlinkSync(pages, path.join(pages, 'alias'), 'dir');
    await expect(local.deleteCustomPageFolder('alias/blog')).rejects.toThrow(ForbiddenException);
    await expect(local.deleteCustomPageFile('/alias', 'keep.png')).rejects.toThrow(
      ForbiddenException,
    );
    expect(fs.existsSync(path.join(pages, 'blog'))).toBe(true);
    expect(fs.existsSync(path.join(pages, 'keep.png'))).toBe(true);
  });
});
