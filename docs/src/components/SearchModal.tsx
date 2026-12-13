import { Command } from 'cmdk';
import { BookOpen, Palette, Plug, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALL_DOCS } from '@/lib/docsRegistry';

export function SearchModal({
  open,
  onOpenChange,
  isEn,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEn: boolean;
}) {
  const navigate = useNavigate();
  const [themes, setThemes] = useState<any[]>([]);
  const [plugins, setPlugins] = useState<any[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === 'Escape' && open) onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open || themes.length > 0) return;
    fetch('/marketplace/themes.json')
      .then((r) => r.json())
      .then((d) => setThemes(d?.themes || []))
      .catch(() => {});
    fetch('/marketplace/plugins.json')
      .then((r) => r.json())
      .then((d) => setPlugins(d?.plugins || []))
      .catch(() => {});
  }, [open, themes.length]);

  if (!open) return null;

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-xs pt-[10dvh] px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        data-testid="docs-search-modal"
        className="w-full max-w-2xl border border-border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Search VanBlog Docs" className="w-full">
          <div className="flex items-center gap-2 border-b border-border px-4">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Command.Input
              autoFocus
              placeholder={isEn ? 'Search documentation, themes, plugins...' : '搜索文档、11 款官方主题、12 款官方插件…'}
              className="h-12 min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              ESC
            </kbd>
          </div>
          <Command.List className="max-h-[60dvh] overflow-y-auto overscroll-contain p-2 text-sm">
            <Command.Empty className="py-10 text-center text-xs text-muted-foreground">
              {isEn ? 'No matching results' : '未找到匹配内容'}
            </Command.Empty>

            <Command.Group
              heading={isEn ? 'Documentation' : '文档中心'}
              className="px-2 py-1.5 text-[11px] font-semibold text-muted-foreground"
            >
              {ALL_DOCS.map((doc) => (
                <Command.Item
                  key={doc.slug}
                  value={`${doc.title} ${doc.slug} ${doc.plainText.slice(0, 260)}`}
                  onSelect={() => go(`/${doc.slug}`)}
                  className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate font-medium">{doc.title}</span>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                    /{doc.slug}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            {themes.length > 0 && (
              <Command.Group
                heading={isEn ? 'Official Themes' : '官方主题市场'}
                className="px-2 py-1.5 text-[11px] font-semibold text-muted-foreground"
              >
                {themes.map((th) => (
                  <Command.Item
                    key={th.themeId}
                    value={`${th.themeId} ${th.name} ${th.manifest?.i18n?.en?.name || ''} ${th.description}`}
                    onSelect={() => go(isEn ? '/en/marketplace/themes' : '/marketplace/themes')}
                    className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Palette className="h-3.5 w-3.5 text-accent shrink-0" />
                      <span className="truncate font-medium">
                        {isEn ? th.manifest?.i18n?.en?.name || th.name : th.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground">{th.themeId}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {plugins.length > 0 && (
              <Command.Group
                heading={isEn ? 'Official Plugins' : '官方插件市场'}
                className="px-2 py-1.5 text-[11px] font-semibold text-muted-foreground"
              >
                {plugins.map((pl) => (
                  <Command.Item
                    key={pl.pluginId}
                    value={`${pl.pluginId} ${pl.name} ${pl.manifest?.i18n?.en?.name || ''} ${pl.description}`}
                    onSelect={() => go(isEn ? '/en/marketplace/plugins' : '/marketplace/plugins')}
                    className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Plug className="h-3.5 w-3.5 text-accent shrink-0" />
                      <span className="truncate font-medium">
                        {isEn ? pl.manifest?.i18n?.en?.name || pl.name : pl.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground">{pl.pluginId}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
