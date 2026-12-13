import { ArrowLeft, ArrowRight, List } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { findDocByPath, SIDEBAR_EN, SIDEBAR_ZH } from '@/lib/docsRegistry';
import { renderDocMarkdown } from '@/lib/markdown';

export function DocsPage({ isEn }: { isEn: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const sidebar = isEn ? SIDEBAR_EN : SIDEBAR_ZH;

  const doc = useMemo(() => findDocByPath(location.pathname), [location.pathname]);
  const html = useMemo(() => (doc ? renderDocMarkdown(doc.body) : ''), [doc]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const flatItems = useMemo(() => sidebar.flatMap((g) => g.items), [sidebar]);
  const curIdx = doc ? flatItems.findIndex((i) => i.slug === doc.slug) : -1;
  const prevItem = curIdx > 0 ? flatItems[curIdx - 1] : null;
  const nextItem = curIdx >= 0 && curIdx < flatItems.length - 1 ? flatItems[curIdx + 1] : null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_200px] gap-8">
        {/* Left Sidebar */}
        <aside className="hidden lg:block sticky top-20 self-start max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain pr-2 space-y-6">
          {sidebar.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                {group.title}
              </div>
              {group.items.map((item) => {
                const active = doc?.slug === item.slug;
                return (
                  <Link
                    key={item.slug}
                    to={`/${item.slug}`}
                    className={`block px-2.5 py-1.5 text-[13px] transition border-l-2 ${
                      active
                        ? 'border-accent bg-muted/70 font-semibold text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                    }`}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Main Content */}
        <article className="min-w-0">
          <label className="lg:hidden block mb-6 text-sm">
            {isEn ? 'Browse documentation' : '浏览文档'}
            <select value={curIdx < 0 ? '' : flatItems[curIdx].slug}
              onChange={(event) => navigate('/' + event.target.value)}
              className="mt-2 w-full min-w-0 rounded-md border border-border bg-card px-3 py-2 text-base">
              <option value="" disabled>{isEn ? 'Choose a topic' : '选择章节'}</option>
              {sidebar.map(group => <optgroup key={group.title} label={group.title}>
                {group.items.map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
              </optgroup>)}
            </select>
          </label>
          {doc ? (
            <>
              {!/^#\s+/m.test(doc.body) && (
                <h1 className="mb-6 text-3xl font-semibold tracking-tight">{doc.title}</h1>
              )}
              <div
                data-testid="doc-article-content"
                className="vb-doc-prose"
                dangerouslySetInnerHTML={{ __html: html }}
              />

              {/* Prev / Next Navigation */}
              {(prevItem || nextItem) && (
                <div className="mt-12 pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {prevItem ? (
                    <Link
                      to={`/${prevItem.slug}`}
                      className="border border-border bg-card p-4 hover:border-foreground/40 transition"
                    >
                      <div className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                        <ArrowLeft className="h-3 w-3" />
                        <span>{isEn ? 'PREVIOUS' : '上一篇'}</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold">{prevItem.title}</div>
                    </Link>
                  ) : (
                    <div />
                  )}
                  {nextItem && (
                    <Link
                      to={`/${nextItem.slug}`}
                      className="border border-border bg-card p-4 text-right hover:border-foreground/40 transition"
                    >
                      <div className="flex items-center justify-end gap-1 font-mono text-[11px] text-muted-foreground">
                        <span>{isEn ? 'NEXT' : '下一篇'}</span>
                        <ArrowRight className="h-3 w-3" />
                      </div>
                      <div className="mt-1 text-sm font-semibold">{nextItem.title}</div>
                    </Link>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="py-20 text-center space-y-4">
              <h1 className="text-2xl font-bold">{isEn ? 'Page Not Found' : '文档页面未找到'}</h1>
              <p className="text-sm text-muted-foreground">
                {isEn
                  ? 'The page you requested may have moved. Try searching with ⌘K or start from the guide.'
                  : '该页面路径已更新，你可以按 ⌘K 搜索或前往快速开始文档。'}
              </p>
              <Link
                to={isEn ? '/en/guide/get-started' : '/guide/get-started'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-background"
              >
                <span>{isEn ? 'Go to Getting Started' : '前往快速开始'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </article>

        {/* Right TOC */}
        <aside className="hidden lg:block sticky top-20 self-start max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain pl-2">
          {doc && doc.headings.length > 0 && (
            <div className="space-y-2 border-l border-border pl-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <List className="h-3 w-3" />
                <span>{isEn ? 'On this page' : '本页目录'}</span>
              </div>
              <ul className="space-y-1.5 text-xs">
                {doc.headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? 'pl-3' : ''}>
                    <a
                      href={`#${h.id}`}
                      className="text-muted-foreground hover:text-foreground transition line-clamp-2"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
