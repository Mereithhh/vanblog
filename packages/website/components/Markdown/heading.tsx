import { BytemdPlugin } from "bytemd";
import { visit } from "unist-util-visit";
import { collectHeadingText, normalizeHeadingText } from "../../utils/headingText";
import { headingHashHref } from "../../utils/headingHash";


const headings = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6'
]

function permalinkClassName(node: {
  properties?: { className?: unknown; class?: unknown };
}): string {
  const props = node.properties || {};
  const className = props.className;
  if (Array.isArray(className)) return className.join(" ");
  if (typeof className === "string") return className;
  return String(props.class ?? "");
}

function hasPermalink(node: { children?: unknown[] }): boolean {
  return (node.children || []).some((child) => {
    const el = child as {
      type?: string;
      tagName?: string;
      properties?: { className?: unknown; class?: unknown };
    };
    return (
      el?.type === "element" &&
      el?.tagName === "a" &&
      /\bheading-permalink\b/.test(permalinkClassName(el))
    );
  });
}

export function isFootnotesHeading(node): boolean {
  const id = node?.properties?.id;
  if (id === "footnote-label" || id === "user-content-footnote-label") {
    return true;
  }
  const className = node?.properties?.className;
  const classes = Array.isArray(className)
    ? className
    : typeof className === "string"
      ? className.split(/\s+/)
      : [];
  return classes.includes("sr-only");
}

// A matching label can still contain a link, image, or footnote worth keeping.
function isPlainTitle(node): boolean {
  if (node.type === "text") return true;
  if (node.tagName === "a" && /\bheading-permalink\b/.test(permalinkClassName(node))) return true;
  return ["strong", "em", "code"].includes(node.tagName) && node.children.every(isPlainTitle);
}

export type RenderedHeading = { level: number; anchor: string; text: string };
export interface HeadingOptions {
  outline?: RenderedHeading[];
  pageHeading?: { title: string; anchor: string | null };
}

export const headingRehypePlugin = ({ outline, pageHeading }: HeadingOptions = {}) => (tree) => {
  const ids = new Set<string>();
  const nextSuffix = new Map<string, number>();
  visit(tree, (node) => {
    if (node.type === "element" && headings.includes(node.tagName)) {
      if (isFootnotesHeading(node)) {
        return;
      }
      if (!node.properties) {
        node.properties = {};
      }
      const title = normalizeHeadingText(collectHeadingText(node));
      if (!title) return;
      let anchor = title;
      let suffix = nextSuffix.get(title) || 2;
      while (ids.has(anchor)) anchor = title + "-" + suffix++;
      ids.add(anchor);
      nextSuffix.set(title, suffix);
      outline?.push({ level: Number(node.tagName.slice(1)), anchor, text: title });
      node.properties['data-id'] = title;
      node.properties['id'] = anchor;
      node.properties['class'] = 'markdown-heading';
      if (title && !hasPermalink(node)) {
        if (!node.children) {
          node.children = [];
        }
        node.children.push({
          type: "element",
          tagName: "a",
          properties: {
            className: ["heading-permalink"],
            href: headingHashHref(anchor),
            title,
          },
          children: [{ type: "text", value: "#" }],
        });
      }
    }
  });

  // Allocate IDs first so links to subsequent headings (e.g. About-2) stay valid.
  if (pageHeading) {
    const first = tree.children.findIndex((node) =>
      node.type !== "comment" && !(node.type === "text" && !node.value.trim())
    );
    const heading = tree.children[first];
    if (
      (heading?.tagName === "h1" || heading?.tagName === "h2") &&
      heading.properties?.["data-id"] === normalizeHeadingText(pageHeading.title) &&
      heading.children.every(isPlainTitle)
    ) {
      pageHeading.anchor = heading.properties.id;
      tree.children.splice(first, 1);
    }
  }
}

export function Heading(options?: HeadingOptions): BytemdPlugin {
  return {
    rehype: (processor) => processor.use(() => headingRehypePlugin(options)),
  };
}
