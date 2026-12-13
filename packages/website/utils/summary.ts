import { getProcessor } from "bytemd";
import gfm from "@bytemd/plugin-gfm";
import directive from "remark-directive";

// Use the viewer's Markdown grammar, but stop at the syntax tree. No HTML,
// highlighting, math or image loading is required for a plain-text summary.
const parser = getProcessor({
  plugins: [gfm(), { remark: (processor) => processor.use(directive) }],
});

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
  const source = (content || "").slice(0, 4096).split(/<!--\s*more\s*-->/i, 1)[0]
    .replace(/<br\s*\/?\s*$/i, " ");
  const plain = textOf(parser.parse(source)).replace(/\s+/g, " ").trim();
  const chars = Array.from(plain);
  return chars.length > limit ? chars.slice(0, limit).join("").trimEnd() + "…" : plain;
}
