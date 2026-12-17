import { useStudio } from '@/lib/studio';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  Bold,
  Braces,
  ChevronDown,
  ClipboardPaste,
  CloudDownload,
  CodeXml,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  SeparatorHorizontal,
  Slash,
  Smile,
  Strikethrough,
  Table2,
  Undo2,
  WrapText,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { CalloutMenu } from './Callout';
import type { CalloutKind } from '@/lib/markdownCodec';
import type { Format } from './sourceCommands';

export type EditorAction = Format | 'undo' | 'redo' | 'table';
const groups = [
  [
    ['undo', Undo2],
    ['redo', Redo2],
  ],
  [
    ['heading', Heading2],
    ['bold', Bold],
    ['italic', Italic],
    ['strike', Strikethrough],
    ['link', Link2],
  ],
  [
    ['bullet', List],
    ['ordered', ListOrdered],
    ['quote', Quote],
    ['code', CodeXml],
    ['fence', Braces],
    ['table', Table2],
  ],
] as const;

export function FormattingTools({
  run,
  slash,
  upload,
  clipboard,
  callout,
  emoji,
  transfer,
  softBreak,
  toggleSoftBreak,
  uploading,
  transferring,
  source,
}: {
  run: (action: EditorAction) => void;
  slash: () => void;
  upload: () => void;
  clipboard: () => void;
  emoji: (value: string) => void;
  callout: (kind: CalloutKind, title: string) => void;
  transfer: () => void;
  softBreak: boolean;
  toggleSoftBreak: () => void;
  uploading: boolean;
  transferring: boolean;
  source: boolean;
}) {
  const { manager } = useStudio();
  const { t } = useAdminLocale();
  const [expanded, setExpanded] = useState(false);
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl+';
  const keys = { bold: 'B', italic: 'I', undo: 'Z', redo: 'Shift+Z', link: 'K' };
  return (
    <div
      className="vb-format-row flex min-w-0 items-start"
      onMouseDown={(event) => {
        // Preserve the editor selection for buttons, but allow the title input
        // in the portaled callout menu to take focus and receive IME input.
        if (event.currentTarget.contains(event.target as Node)) event.preventDefault();
      }}
    >
      <div className="vb-format-tools flex items-center" data-expanded={expanded}>
        <Button
          size="icon"
          variant="ghost"
          data-testid="toolbar-upload-img-btn"
          disabled={uploading}
          title={
            t(uploading ? 'uploading' : 'editorUploadImg') +
            (manager ? ' · PDF / MP4 / ZIP / DOCX / XLSX (50 MB)' : '')
          }
          aria-label={t('editorUploadImg')}
          onClick={upload}
        >
          <ImagePlus />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-testid="toolbar-clipboard"
          className="vb-quick-tool"
          disabled={uploading}
          title={t('clipboardUpload')}
          aria-label={t('clipboardUpload')}
          onClick={clipboard}
        >
          <ClipboardPaste />
          <span>{t('clipboardLabel')}</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-testid="format-more"
          className="vb-quick-tool vb-more-tool"
          title={t('insertMore')}
          aria-label={t('insertMore')}
          onClick={() => run('more')}
        >
          <SeparatorHorizontal />
          <span>more</span>
        </Button>
        <CalloutMenu insert={callout} />
        <Button
          size="icon"
          variant="ghost"
          data-testid="toolbar-slash-btn"
          title={t('commands')}
          aria-label={t('commands')}
          onClick={slash}
        >
          <Slash />
        </Button>
        <EmojiMenu insert={emoji} />
        {groups.map((group) => (
          <div key={group[0][0]} className="vb-tool-group flex items-center">
            {group.map(([key, Icon]) => {
              const label = t('format_' + key);
              const shortcut =
                keys[key] && (key !== 'link' || source) ? ' · ' + mod + keys[key] : '';
              return (
                <Button
                  key={key}
                  size="icon"
                  variant="ghost"
                  title={label + shortcut}
                  data-testid={'format-' + key}
                  aria-label={label}
                  onClick={() => run(key)}
                >
                  <Icon />
                </Button>
              );
            })}
          </div>
        ))}
        <Button
          size="icon"
          variant="ghost"
          data-testid="toolbar-transfer-imgs-btn"
          disabled={transferring}
          title={t('editorTransferImgs')}
          aria-label={t('editorTransferImgs')}
          onClick={transfer}
        >
          <CloudDownload />
        </Button>
        {source && (
          <Button
            size="icon"
            variant={softBreak ? 'secondary' : 'ghost'}
            data-testid="toolbar-soft-break-btn"
            data-active={String(softBreak)}
            aria-pressed={softBreak}
            onClick={toggleSoftBreak}
            title={t('softBreakHint')}
            aria-label={t('editorSoftBreak')}
          >
            <WrapText />
          </Button>
        )}
      </div>
      <Button
        className="vb-expand-tools shrink-0"
        size="icon"
        variant="ghost"
        aria-expanded={expanded}
        title={t('allTools')}
        aria-label={t('allTools')}
        onClick={() => setExpanded((v) => !v)}
      >
        <ChevronDown className={expanded ? 'rotate-180' : ''} />
      </Button>
    </div>
  );
}

const emojis = [
  '😀',
  '😊',
  '😂',
  '🤣',
  '😍',
  '🥰',
  '🤔',
  '😅',
  '🥲',
  '😭',
  '😎',
  '🤯',
  '👍',
  '👏',
  '🙌',
  '🙏',
  '🤝',
  '💪',
  '❤️',
  '✨',
  '🎉',
  '🔥',
  '🌟',
  '🚀',
  '📝',
  '💡',
  '📌',
  '📷',
  '🌱',
  '☕',
  '✅',
  '❌',
  '⚠️',
  '🔍',
  '🔗',
  '👉',
];

function EmojiMenu({ insert }: { insert: (emoji: string) => void }) {
  const { t } = useAdminLocale();
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger asChild>
        <Button
          size="icon"
          variant="ghost"
          data-testid="toolbar-emoji"
          title={t('insertEmoji')}
          aria-label={t('insertEmoji')}
        >
          <Smile />
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          sideOffset={8}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="z-50 grid grid-cols-6 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg"
        >
          {emojis.map((emoji) => (
            <Dropdown.Item
              key={emoji}
              onSelect={() => insert(emoji)}
              className="grid size-10 cursor-pointer place-items-center rounded-md text-xl outline-none data-highlighted:bg-muted"
            >
              {emoji}
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
