import * as Dropdown from '@radix-ui/react-dropdown-menu';
import frontMatter from 'front-matter';
import { BookTemplate, Download, Ellipsis, FileUp, Keyboard } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button, Modal } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';

export function WritingMenu({
  showTemplates,
  onImport,
  onExport,
  onTemplate,
}: {
  showTemplates: boolean;
  onImport: (content: string) => void;
  onExport: () => void;
  onTemplate: () => void;
}) {
  const { t } = useAdminLocale();
  const [help, setHelp] = useState(false);
  const [incoming, setIncoming] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl+';

  async function preview(file: File) {
    try {
      const { body } = frontMatter(await file.text());
      if (!body.trim()) throw new Error();
      setIncoming(body);
    } catch {
      toast.error(t('importFailed'));
    }
  }

  return (
    <>
      <Dropdown.Root>
        <Dropdown.Trigger asChild>
          <Button
            variant="ghost"
            size="icon"
            data-testid="writing-menu"
            aria-label={t('writingMenu')}
            title={t('writingMenu')}
          >
            <Ellipsis className="size-4" />
          </Button>
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content
            align="end"
            sideOffset={8}
            className="z-50 min-w-44 rounded-lg border border-border bg-card p-1 shadow-lg"
          >
            {(
              [
                ['applyTemplate', BookTemplate, onTemplate],
                ['importBody', FileUp, () => input.current?.click()],
                ['editorExportMd', Download, onExport],
                ['shortcuts', Keyboard, () => setHelp(true)],
              ] as const
            ).map(
              ([key, Icon, run]) =>
                (key !== 'applyTemplate' || showTemplates) && (
                  <Dropdown.Item
                    key={key}
                    onSelect={run}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-muted"
                  >
                    <Icon className="size-4" />
                    {t(key)}
                  </Dropdown.Item>
                ),
            )}
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
      <input
        ref={input}
        type="file"
        accept=".md,.markdown,text/markdown"
        className="hidden"
        data-testid="import-body"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void preview(file);
          event.target.value = '';
        }}
      />
      <Modal
        open={incoming !== null}
        onOpenChange={() => setIncoming(null)}
        title={t('importBody')}
        description={t('importHint')}
        footer={
          <>
            <Button variant="outline" onClick={() => setIncoming(null)}>
              {t('cancel')}
            </Button>
            <Button
              data-testid="confirm-import"
              onClick={() => {
                onImport(incoming);
                setIncoming(null);
              }}
            >
              {t('replaceBody')}
            </Button>
          </>
        }
      >
        <pre className="whitespace-pre-wrap break-words text-sm">{incoming}</pre>
      </Modal>
      <Modal open={help} onOpenChange={setHelp} title={t('shortcuts')} description={t('editorSource')}>
        <dl className="divide-y divide-border text-sm">
          {[
            ['save', mod + 'S'],
            ['format_bold', mod + 'B'],
            ['format_italic', mod + 'I'],
            ['format_link', mod + 'K'],
            ['format_undo', mod + 'Z'],
            ['format_redo', mod + 'Shift+Z'],
            ['commands', '/'],
            ['exitFocus', 'Esc'],
          ].map(([label, key]) => (
            <div key={label} className="flex items-center justify-between py-2">
              <dt>{t(label)}</dt>
              <dd>
                <kbd className="rounded bg-muted px-2 py-1 text-xs">{key}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </Modal>
    </>
  );
}
