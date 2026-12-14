import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Node } from '@tiptap/react';
import { ChevronDown, CircleAlert, Info, Lightbulb, NotebookPen, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Button, Input } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { calloutKinds, type CalloutKind } from '@/lib/markdownCodec';

const icons = { info: Info, tip: Lightbulb, danger: CircleAlert, warning: TriangleAlert, note: NotebookPen };

export const VanBlogCallout = Node.create({
  name: 'vanblogCallout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      kind: { default: 'tip', parseHTML: (el) => el.dataset.callout },
      title: { default: '', parseHTML: (el) => el.dataset.title || '' },
    };
  },
  parseHTML() {
    return calloutKinds.map((kind) => ({ tag: `aside[data-callout="${kind}"]` }));
  },
  renderHTML({ node }) {
    const { kind, title } = node.attrs;
    return ['aside', { class: 'vb-callout ' + kind, 'data-callout': kind, 'data-title': title }, 0];
  },
});

export function CalloutMenu({ insert }: { insert: (kind: CalloutKind, title: string) => void }) {
  const { t } = useAdminLocale();
  const [title, setTitle] = useState('');
  return (
    <Dropdown.Root
      modal={false}
      onOpenChange={(open) => {
        if (open) setTitle('');
      }}
    >
      <Dropdown.Trigger asChild>
        <Button
          size="sm"
          variant="ghost"
          data-testid="toolbar-callout"
          className="vb-quick-tool"
          aria-label={t('callout')}
          title={t('callout')}
        >
          <Lightbulb />
          <span>{t('calloutLabel')}</span>
          <ChevronDown className="vb-mini-chevron" />
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          sideOffset={8}
          align="start"
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="z-50 w-60 max-w-[92vw] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg"
        >
          <div className="p-2">
            <Input
              placeholder={t('calloutTitle')}
              aria-label={t('calloutTitle')}
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Escape' && event.key !== 'ArrowDown') event.stopPropagation();
              }}
            />
          </div>
          {calloutKinds.map((kind) => {
            const Icon = icons[kind];
            const label = t('callout_' + kind);
            return (
              <Dropdown.Item
                key={kind}
                data-testid={'callout-' + kind}
                onSelect={() => insert(kind, title.trim() || label)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-muted"
              >
                <Icon className={'vb-callout-icon size-4 ' + kind} />
                {label}
                <code className="ml-auto text-xs text-muted-foreground">:::{kind}</code>
              </Dropdown.Item>
            );
          })}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
