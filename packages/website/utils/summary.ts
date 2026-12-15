import { getProcessor } from "bytemd";
import gfm from "@bytemd/plugin-gfm";
import directive from "remark-directive";
import { visit, EXIT } from "unist-util-visit";

// Use the viewer's Markdown grammar, but stop at the syntax tree. No HTML,
// highlighting, math or image loading is required for a plain-text summary.
const parser = getProcessor({
  plugins: [gfm(), { remark: (processor) => processor.use(directive) }],
});

// Read the marker from the Markdown tree. A literal example in a code
// span or fence is a different node and must remain visible to readers.
const divider = /^\s*<!--\s*more\s*-->/i;
export function excerptSource(markdown: string): string {
  if (!/<!--\s*more\s*-->/i.test(markdown)) return markdown;
  let end = markdown.length;
  visit(parser.parse(markdown), "html", (node: { value: string; position?: { start: { offset?: number } } }) => {
    if (divider.test(node.value) && node.position?.start.offset != null) {
      end = node.position.start.offset;
      return EXIT;
    }
  });
  return markdown.slice(0, end);
}

type Node = { type: string; value?: string; children?: Node[] };

function textOf(node: Node): string {
  switch (node.type) {
    case "inlineCode":
    case "text":
      return node.value || "";
    case "html":
    case "break":
      return " ";
    case "code":
    case "image":
    case "imageReference":
      return "";
    default: {
      const inline = ["paragraph", "heading", "link", "linkReference", "strong", "emphasis", "delete"];
      return (node.children || []).map(textOf).join(inline.includes(node.type) ? "" : " ");
    }
  }
}

export function articleSummary(content: string, limit = 140) {
  // Bound work on archive pages with many long articles.
  const source = excerptSource((content || "").slice(0, 4096))
    .replace(/<br\s*\/?\s*$/i, " ");
  const plain = textOf(parser.parse(source)).replace(/\s+/g, " ").trim();
  const chars = Array.from(plain);
  return chars.length > limit ? chars.slice(0, limit).join("").trimEnd() + "…" : plain;
}

const previewNodes = new Set([
  "root", "paragraph", "text", "break", "emphasis", "strong", "delete",
  "inlineCode", "link", "blockquote", "code",
]);

// Preserve short, author-delimited previews and short code notes. Don't mount
// media, interactive diagrams or article-local IDs on a page with many posts.
export function studioExcerpt(content: string): string | undefined {
  const source = (content || "").slice(0, 4096);
  const excerpt = excerptSource(source);
  if (excerpt === source && !/^(?:`{3}|~{3})/m.test(source)) return;
  const markdown = excerpt.trim();
  if (!markdown || markdown.length > 512 || markdown.split("\n").length > 10) return;

  let supported = true;
  visit(parser.parse(markdown), (node: { type: string; lang?: string }) => {
    if (!previewNodes.has(node.type) ||
      (node.type === "code" && node.lang?.toLowerCase() === "mermaid")) {
      supported = false;
      return EXIT;
    }
  });
  return supported ? markdown : undefined;
}
