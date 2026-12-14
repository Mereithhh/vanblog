import { articleSummary } from "./summary";

export interface FaqItem {
  question: string;
  answer: string;
}

function cleanPlainText(md: string, maxLen = 220): string {
  const plain = String(md || "")
    .replace(/<!--\s*more\s*-->/gi, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/[*_~>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trim()}...` : plain;
}

export function extractFaqItems(markdown: string): FaqItem[] {
  const text = String(markdown || "");
  const faqMatch = text.match(/^##\s+.*(?:FAQ|常见问题|Q&A|Frequently Asked Questions).*$/im);
  if (!faqMatch || faqMatch.index === undefined) return [];
  const afterFaq = text.slice(faqMatch.index + faqMatch[0].length);
  const nextH2 = afterFaq.search(/^##\s+/m);
  const section = nextH2 >= 0 ? afterFaq.slice(0, nextH2) : afterFaq;

  const items: FaqItem[] = [];
  const parts = section.split(/^###\s+/m).slice(1);
  for (const part of parts) {
    const lines = part.split(/\r?\n/);
    const q = (lines[0] || "").trim();
    const a = cleanPlainText(lines.slice(1).join("\n"), 400);
    if (q && a) {
      items.push({ question: q, answer: a });
    }
  }
  return items.slice(0, 12);
}

export function buildWebsiteJsonLd(opts: {
  siteName: string;
  description: string;
  baseUrl?: string;
  author?: string;
  socials?: Array<{ value?: string }>;
  siteLanguage?: string;
}) {
  const origin = String(opts.baseUrl || "").replace(/\/+$/, "");
  const sameAs = (opts.socials || [])
    .map((s) => String(s?.value || "").trim())
    .filter((v) => /^https?:\/\//i.test(v));

  const graph: Record<string, any>[] = [
    {
      "@type": "WebSite",
      name: opts.siteName || "VanBlog",
      description: opts.description || "",
      inLanguage: opts.siteLanguage || "zh-CN",
      ...(origin
        ? {
            url: `${origin}/`,
            potentialAction: {
              "@type": "SearchAction",
              target: `${origin}/?search={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          }
        : {}),
    },
  ];

  if (opts.author) {
    graph.push({
      "@type": "Person",
      name: opts.author,
      ...(origin ? { url: `${origin}/about` } : {}),
      ...(sameAs.length ? { sameAs } : {}),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function buildArticleJsonLd(opts: {
  title: string;
  slug: string;
  content: string;
  category?: string;
  tags?: string[];
  cover?: string | null;
  author?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  siteName?: string;
  siteUrl?: string;
  siteLanguage?: string;
}) {
  const origin = String(opts.siteUrl || "").replace(/\/+$/, "");
  const postPath = `/post/${encodeURIComponent(opts.slug)}`;
  const postUrl = origin ? `${origin}${postPath}` : postPath;
  const plainBody = cleanPlainText(opts.content, 50000);
  const cjk = (plainBody.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = plainBody.replace(/[\u4e00-\u9fff]/g, " ").trim().split(/\s+/).filter(Boolean).length;
  const wordCount = cjk + latin;
  const description = articleSummary(opts.content, 180);

  const graph: Record<string, any>[] = [
    {
      "@type": "BlogPosting",
      headline: opts.title,
      description,
      url: postUrl,
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": postUrl,
      },
      inLanguage: opts.siteLanguage || "zh-CN",
      wordCount,
      ...(opts.category ? { articleSection: opts.category } : {}),
      ...(opts.tags && opts.tags.length ? { keywords: opts.tags.join(", ") } : {}),
      ...(opts.cover ? { image: [opts.cover] } : {}),
      ...(opts.createdAt ? { datePublished: new Date(opts.createdAt).toISOString() } : {}),
      ...(opts.updatedAt ? { dateModified: new Date(opts.updatedAt).toISOString() } : {}),
      author: {
        "@type": "Person",
        name: opts.author || opts.siteName || "Mereith",
      },
      publisher: {
        "@type": "Organization",
        name: opts.siteName || "VanBlog",
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: opts.siteName || "Home",
          item: origin ? `${origin}/` : "/",
        },
        ...(opts.category
          ? [
              {
                "@type": "ListItem",
                position: 2,
                name: opts.category,
                item: origin
                  ? `${origin}/category/${encodeURIComponent(opts.category)}`
                  : `/category/${encodeURIComponent(opts.category)}`,
              },
            ]
          : []),
        {
          "@type": "ListItem",
          position: opts.category ? 3 : 2,
          name: opts.title,
          item: postUrl,
        },
      ],
    },
  ];

  const faqItems = extractFaqItems(opts.content);
  if (faqItems.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
