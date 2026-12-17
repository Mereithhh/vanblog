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
