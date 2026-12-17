import fs from 'node:fs';
import path from 'node:path';
import { config } from 'src/config';
import { resolveSafeImagePath, SERVE_IMAGE_MIME } from './staticServe';

// Only copy real local images. Never fetch an address from an article.
export function portableMarkdown(content: string, cover: string, dest: string, baseUrl: string) {
  const image = (raw: string) => {
    try {
      const url = new URL(raw, baseUrl);
      if (url.origin !== new URL(baseUrl).origin || !/^\/static\/img\/[^/]+$/.test(url.pathname))
        return raw;
      const name = decodeURIComponent(url.pathname.slice('/static/img/'.length));
      const file = resolveSafeImagePath(path.join(config.staticPath, 'img'), name);
      if (
        !Object.prototype.hasOwnProperty.call(
          SERVE_IMAGE_MIME,
          path.extname(name).slice(1).toLowerCase(),
        ) ||
        !fs.lstatSync(file).isFile()
      )
        return raw;
      const target = path.join(dest, 'images', name);
      if (!fs.existsSync(target)) {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(file, target);
      }
      return './images/' + encodeURIComponent(name) + url.search + url.hash;
    } catch {
      return raw;
    }
  };
  const body = content.replace(
    /```[^]*?```|`[^`\n]*`|(?:!\[[^\]\n]*\]\(\s*<?|<img\b[^>]*?\bsrc\s*=\s*["']|^\s{0,3}\[[^\]]+\]:\s*<?)([^\s"')>]+)/gim,
    (match, raw) => (raw ? match.slice(0, -raw.length) + image(raw) : match),
  );
  return { body, cover: cover ? image(cover) : '' };
}
