import { BytemdPlugin } from "bytemd";
import { visit } from "unist-util-visit";

export function isInPageHashHref(href: unknown): boolean {
  return typeof href === "string" && href.startsWith("#");
}

export type ExcerptLinks = { href: string; target: string };

export const linkTargetRehypePlugin = (article?: ExcerptLinks) => (tree) => {
  visit(tree, (node) => {
    if (node.type === "element" && node.tagName === "a") {
      if (!node.properties) {
        node.properties = {};
      }
      const href = node.properties.href;
      if (
        !article &&
        typeof href === "string" &&
        /^\/api\/public\/attachments\/[a-f0-9-]{36}\.mp4$/.test(href)
      ) {
        node.tagName = "video";
        node.properties = {
          src: href,
          controls: true,
          playsInline: true,
          preload: "metadata",
          style: "max-width:100%;height:auto",
        };
        return;
      }
      // A preview lives on a different document. Resolve only local references,
      // leaving schemes and protocol-relative URLs to the normal link policy.
      if (article && typeof href === "string" && !/^(?:[a-z][a-z0-9+.-]*:|[/\\]{2})/i.test(href.trim())) {
        const base = new URL(article.href, "https://blog.invalid");
        const url = new URL(href, base);
        if (url.origin === base.origin && !url.pathname.startsWith("//")) {
          node.properties.href = url.pathname + url.search + url.hash;
          node.properties.target = article.target;
          if (article.target === "_blank") node.properties.rel = "noopener noreferrer";
          return;
        }
      }
      // Footnote refs/backrefs (and other in-page anchors) must stay on this
      // document. target=_blank would open a new page of the same article.
      if (isInPageHashHref(node.properties.href)) {
        return;
      }
      node.properties.target = "_blank";
      node.properties.rel = "noopener noreferrer";
    }
  });
}

export function LinkTarget(article?: ExcerptLinks): BytemdPlugin {
  return {
    rehype: (processor) => processor.use(() => linkTargetRehypePlugin(article)),
  };
}
