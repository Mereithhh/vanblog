import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Head } from "next/document";

const styles = new Map<string, string>();
const MAX_INLINE_BYTES = 192 * 1024;

// Read only immutable chunks from Next's build manifest. Leave remote assets,
// relative URLs and missing files to Next's regular stylesheet loader.
function readStyle(file: string) {
  if (!/^static\/css\/[a-f0-9]+\.css$/i.test(file)) return;
  if (styles.has(file)) return styles.get(file);
  try {
    const css = readFileSync(join(process.cwd(), ".next/static/css", file.slice("static/css/".length)), "utf8");
    if (/<\/style|@import|url\(\s*["']?(?!["']|data:|https?:|\/|#)/i.test(css)) return;
    styles.set(file, css);
    return css;
  } catch {
    return;
  }
}

// Pages Router keeps global styles across navigations and toggles route styles
// by data-n-href. Preserve the order and ownership of the original links.
export class ReaderHead extends Head {
  getCssLinks(files: Parameters<Head["getCssLinks"]>[0]) {
    const links = super.getCssLinks(files);
    // Docker ships placeholder pages. Preserve their links for the server's
    // startup CDN rewrite, and inline only when generating the actual site.
    if (!links || process.env.NODE_ENV !== "production" || process.env.isBuild === "t" ||
        process.env.VAN_BLOG_CDN_URL?.trim() || process.env.VAN_BLOG_INLINE_CSS === "false") {
      return links;
    }

    const inline = new Map<string, string>();
    let remaining = MAX_INLINE_BYTES;
    for (const file of files.allFiles) {
      const href = "/_next/" + file;
      if (!links.some(link => link.props.href === href && link.props.rel === "stylesheet")) continue;
      const css = readStyle(file);
      if (!css) continue;
      remaining -= Buffer.byteLength(css);
      if (remaining < 0) return links;
      inline.set(href, css);
    }
    return links.map(link => {
      const { href, rel, nonce } = link.props;
      const css = inline.get(href);
      if (!css) return link;
      if (rel === "preload") return null;
      return (
        <style key={href} nonce={nonce}
          data-n-href={link.props["data-n-p"] != null ? href : undefined}
          dangerouslySetInnerHTML={{ __html: css }}
        />
      );
    }).filter(Boolean);
  }
}
