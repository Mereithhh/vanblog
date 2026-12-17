// Database IDs are allocated by VanBlog. Aliases change only the public URL.
export function importMetadata(attrs: Record<string, any>) {
  const alias = Array.isArray(attrs.alias) ? attrs.alias[0] : attrs.alias;
  const url = String(attrs.url || '').match(/^(?:\/post\/)?([^/?#:]+)\/?$/);
  const pathname = String(
    attrs.pathname || attrs.slug || alias || url?.[1] || attrs.abbrlink || '',
  );
  const updated = attrs.updated || attrs.updatedAt;
  const created = attrs.createdAt || attrs.date;
  return {
    pathname,
    disableComments: attrs.comment === false || attrs.comments === false,
    ...(Number.isFinite(Date.parse(updated)) ? { updatedAt: new Date(updated) } : {}),
    ...(Number.isFinite(Date.parse(created)) ? { createdAt: new Date(created) } : {}),
  };
}
