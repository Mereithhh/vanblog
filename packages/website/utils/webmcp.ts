import { SiteLocale } from "./i18n";

export interface WebMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
  annotations?: { readOnlyHint?: boolean };
  execute: (args: Record<string, any>) => Promise<{ content: Array<{ type: "text"; text: string }> }>;
}

interface ModelContextLike {
  registerTool?: (tool: WebMcpToolDefinition) => Promise<void> | void;
  unregisterTool?: (name: string) => Promise<void> | void;
}

export function getBrowserModelContext(): ModelContextLike | null {
  if (typeof window === "undefined") return null;
  const docMc = (document as any)?.modelContext;
  if (docMc && typeof docMc.registerTool === "function") return docMc;
  const navMc = (navigator as any)?.modelContext;
  if (navMc && typeof navMc.registerTool === "function") return navMc;
  return null;
}

function textResult(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
    ],
  };
}

export function buildStorefrontWebMcpTools(handlers: {
  setLocale: (loc: SiteLocale) => void;
  toggleTheme: () => string;
}): WebMcpToolDefinition[] {
  return [
    {
      name: "search_posts",
      description: "Search public blog posts on this VanBlog site by keyword and return matching titles, URLs, categories, and tags.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Keyword to search for across post titles and content." },
        },
        required: ["query"],
      },
      annotations: { readOnlyHint: true },
      execute: async (args) => {
        const q = String(args?.query || "").trim();
        const res = await fetch(`/api/public/search?value=${encodeURIComponent(q)}`);
        const json = await res.json();
        return textResult(json?.data || { total: 0, data: [] });
      },
    },
    {
      name: "get_current_post_markdown",
      description:
        "Retrieve clean Markdown with YAML Front Matter for the currently opened blog post (or page metadata if not on a post page).",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: { readOnlyHint: true },
      execute: async () => {
        const pathname = window.location.pathname;
        const m = pathname.match(/^\/post\/([^/?#]+)/);
        if (m && m[1]) {
          const slug = decodeURIComponent(m[1]).replace(/\.md$/i, "");
          const res = await fetch(`/post/${encodeURIComponent(slug)}.md`);
          if (res.ok) {
            return textResult(await res.text());
          }
        }
        return textResult({
          url: window.location.href,
          title: document.title,
          lang: document.documentElement.lang,
          hint: "Navigate to a /post/<slug> page to read full article Markdown, or fetch /llms.txt for the site directory.",
        });
      },
    },
    {
      name: "list_categories_and_tags",
      description: "List all public categories, tags, and total article count on this VanBlog site.",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: { readOnlyHint: true },
      execute: async () => {
        const res = await fetch("/api/public/meta");
        const json = await res.json();
        return textResult({
          siteName: json?.data?.meta?.siteInfo?.siteName,
          categories: json?.data?.meta?.categories || [],
          tags: json?.data?.tags || [],
          totalArticles: json?.data?.totalArticles || 0,
        });
      },
    },
    {
      name: "switch_site_locale",
      description: "Switch the storefront display language between zh-CN (Simplified Chinese), en (English), and zh-TW (Traditional Chinese).",
      inputSchema: {
        type: "object",
        properties: {
          locale: { type: "string", enum: ["zh-CN", "en", "zh-TW"] },
        },
        required: ["locale"],
      },
      annotations: { readOnlyHint: false },
      execute: async (args) => {
        const next = args?.locale as SiteLocale;
        handlers.setLocale(next);
        return textResult({ switched: true, locale: next });
      },
    },
    {
      name: "toggle_theme_mode",
      description: "Toggle between light and dark appearance mode on this VanBlog storefront.",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: { readOnlyHint: false },
      execute: async () => {
        const mode = handlers.toggleTheme();
        return textResult({ toggled: true, mode });
      },
    },
    {
      name: "post_comment",
      description: "Submit a comment on the current blog page using VanBlog's native built-in comment engine.",
      inputSchema: {
        type: "object",
        properties: {
          nick: { type: "string", description: "Commenter display name." },
          comment: { type: "string", description: "Comment body (Markdown supported)." },
          mail: { type: "string", description: "Optional commenter email." },
          link: { type: "string", description: "Optional commenter website URL." },
        },
        required: ["nick", "comment"],
      },
      annotations: { readOnlyHint: false },
      execute: async (args) => {
        const res = await fetch("/api/comment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: window.location.pathname,
            nick: String(args?.nick || "").trim(),
            comment: String(args?.comment || "").trim(),
            mail: String(args?.mail || "").trim(),
            link: String(args?.link || "").trim(),
          }),
        });
        const json = await res.json();
        return textResult(json);
      },
    },
  ];
}

export function mountStorefrontWebMcp(handlers: {
  setLocale: (loc: SiteLocale) => void;
  toggleTheme: () => string;
}): () => void {
  if (typeof window === "undefined") return () => {};
  const tools = buildStorefrontWebMcpTools(handlers);
  const mc = getBrowserModelContext();
  const registered: string[] = [];

  (window as any).__VANBLOG_WEBMCP__ = {
    scope: "storefront",
    supported: Boolean(mc),
    tools: tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
      annotations: t.annotations,
    })),
    invoke: async (name: string, args: Record<string, any> = {}) => {
      const tool = tools.find((t) => t.name === name);
      if (!tool) throw new Error(`Unknown WebMCP tool: ${name}`);
      return tool.execute(args);
    },
  };

  if (mc && typeof mc.registerTool === "function") {
    for (const tool of tools) {
      Promise.resolve(mc.registerTool(tool))
        .then(() => {
          registered.push(tool.name);
        })
        .catch(() => {
          // non-fatal if browser denies duplicate registration
        });
    }
  }

  return () => {
    if (mc && typeof mc.unregisterTool === "function") {
      for (const name of registered) {
        Promise.resolve(mc.unregisterTool(name)).catch(() => {});
      }
    }
  };
}
