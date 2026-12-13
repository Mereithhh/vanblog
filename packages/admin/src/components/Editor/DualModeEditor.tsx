import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown as cmMarkdown } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { EditorState } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView, keymap, lineNumbers, placeholder as cmPlaceholder } from '@codemirror/view';
import ImageExtension from '@tiptap/extension-image';
import LinkExtension from '@tiptap/extension-link';
import PlaceholderExtension from '@tiptap/extension-placeholder';
import TableExtension from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import { EditorContent, Node, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

const VanBlogMoreDivider = Node.create({
  name: 'vanblogMoreDivider',
  group: 'block',
  atom: true,
  parseHTML() {
    return [{ tag: 'hr[data-vanblog-more="true"]' }];
  },
  renderHTML() {
    return ['hr', { 'data-vanblog-more': 'true', class: 'vb-more-divider' }];
  },
});
import 'katex/dist/katex.min.css';
import {
  Bold,
  CloudDownload,
  Code2,
  Columns2,
  Eye,
  FileText,
  Heading2,
  ImagePlus,
  Italic,
  List,
  Maximize2,
  Slash,
  Sparkles,
  Table2,
  WrapText,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useAdminLocale } from '@/lib/i18n';
import {
  markdownToTiptapHtml,
  renderMarkdownPreview,
  tiptapHtmlToMarkdown,
} from '@/lib/markdownCodec';
import { applySoftLineBreakToText, cn } from '@/lib/utils';
import { SlashCommandItem, SlashMenu } from './SlashMenu';

export type EditorMode = 'source' | 'rich';
export type SourceLayout = 'split' | 'editor' | 'focus';

const SOFT_BREAK_KEY = 'vanblog_editor_soft_break';

export function DualModeEditor({
  value,
  onChange,
  onSelectionAi,
  onSlashAi,
}: {
  value: string;
  onChange: (next: string) => void;
  onSelectionAi: (selectedText: string, action: string) => void;
  onSlashAi: (action: string, instruction?: string) => void;
}) {
  const { t } = useAdminLocale();
  const [mode, setMode] = useState<EditorMode>('source');
  const narrow = useMediaQuery('(max-width: 47.999rem)');
  const [reading, setReading] = useState(false);
  const [sourceLayout, setSourceLayout] = useState<SourceLayout>('split');
  const [softBreak, setSoftBreak] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SOFT_BREAK_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [transferring, setTransferring] = useState(false);

  const previewOnly = narrow && reading;
  const showPreview = narrow ? reading : sourceLayout === 'split';
  useEffect(() => {
    if (!narrow || mode !== 'source') setReading(false);
  }, [narrow, mode]);
  const cmHostRef = useRef<HTMLDivElement | null>(null);
  const cmViewRef = useRef<EditorView | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const softBreakRef = useRef(softBreak);
  softBreakRef.current = softBreak;
  const isInternalChangeRef = useRef(false);

  const toggleSoftBreak = () => {
    const next = !softBreak;
    setSoftBreak(next);
    try {
      window.localStorage.setItem(SOFT_BREAK_KEY, String(next));
    } catch {
      // ignore
    }
    toast.success(next ? '已开启软换行（回车补双空格）' : '已关闭软换行');
  };

  // Upload image helper shared by toolbar button, paste, and drag-and-drop
  const uploadAndInsertImage = useCallback(
    async (file: File) => {
      setUploading(true);
      try {
        const res = await api.uploadImg(file, false);
        const url = res?.data?.src || res?.data?.url;
        if (!url || res?.statusCode !== 200) {
          toast.error(res?.message || '图片上传失败（仅支持合法 PNG/JPEG/GIF/WebP/AVIF）');
          return;
        }
        const alt = file.name.replace(/\.[^.]+$/, '') || 'image';
        const snippet = `![${alt}](${url})`;
        if (mode === 'source' && cmViewRef.current) {
          const view = cmViewRef.current;
          const pos = view.state.selection.main.head;
          view.dispatch({ changes: { from: pos, to: pos, insert: snippet } });
        } else if (mode === 'rich' && tiptapEditor) {
          tiptapEditor.chain().focus().setImage({ src: url, alt }).run();
        } else {
          onChange(`${valueRef.current}\n\n${snippet}\n`);
        }
        toast.success('图片已上传并插入');
      } catch {
        toast.error('图片上传失败');
      } finally {
        setUploading(false);
      }
    },
    [mode, onChange],
  );

  // TipTap Rich Text Editor
  const tiptapEditor = useEditor({
    extensions: [
      VanBlogMoreDivider,
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      TableExtension.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      ImageExtension.configure({ inline: false }),
      LinkExtension.configure({ openOnClick: false }),
      PlaceholderExtension.configure({
        placeholder: '输入正文，或键入 / 唤出 Slash Command 与 AI 写作助手…',
      }),
    ],
    content: '',
    onUpdate: ({ editor }) => {
      if (isInternalChangeRef.current) return;
      const md = tiptapHtmlToMarkdown(editor.getHTML());
      onChange(md);
      // Detect slash command at end of current paragraph
      const { from } = editor.state.selection;
      const textBefore = editor.state.doc.textBetween(Math.max(0, from - 24), from, '\n');
      const m = textBefore.match(/(?:^|\s)\/([a-zA-Z0-9\u4e00-\u9fff-]*)$/);
      if (m) {
        setSlashOpen(true);
        setSlashQuery(m[1] || '');
      } else {
        setSlashOpen(false);
      }
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to } = editor.state.selection;
      if (to > from) {
        setSelectedText(editor.state.doc.textBetween(from, to, '\n').trim());
      } else {
        setSelectedText('');
      }
    },
  });

  // Sync Markdown into TipTap whenever switching to rich mode or external value replaces content
  useEffect(() => {
    if (mode === 'rich' && tiptapEditor) {
      const currentMd = tiptapHtmlToMarkdown(tiptapEditor.getHTML());
      if (currentMd !== value.trim()) {
        isInternalChangeRef.current = true;
        tiptapEditor.commands.setContent(markdownToTiptapHtml(value), false);
        setTimeout(() => {
          isInternalChangeRef.current = false;
        }, 0);
      }
    }
  }, [mode, value, tiptapEditor]);

  // Mount CodeMirror 6 in source mode
  useEffect(() => {
    if (mode !== 'source' || !cmHostRef.current) return;
    const isDark = document.documentElement.classList.contains('dark');

    const enterHandler = keymap.of([
      {
        key: 'Enter',
        run: (view) => {
          if (!softBreakRef.current) return false;
          const { head } = view.state.selection.main;
          const line = view.state.doc.lineAt(head);
          const trimmed = line.text.trim();
          const inFence =
            (view.state.doc.sliceString(0, line.from).match(/^(`{3,}|~{3,})/gm) || []).length % 2 ===
            1;
          if (
            inFence ||
            !trimmed ||
            /^#{1,6}\s/.test(trimmed) ||
            /  $/.test(line.text) ||
            head !== line.to
          ) {
            return false;
          }
          view.dispatch({
            changes: { from: head, to: head, insert: '  \n' },
            selection: { anchor: head + 3 },
          });
          return true;
        },
      },
    ]);

    const state = EditorState.create({
      doc: valueRef.current,
      extensions: [
        lineNumbers(),
        history(),
        enterHandler,
        keymap.of([...defaultKeymap, ...historyKeymap]),
        cmMarkdown({ codeLanguages: languages }),
        cmPlaceholder('使用 Markdown 写作，输入 / 唤出 Slash Command 或选中文本触发 AI 润色…'),
        EditorView.lineWrapping,
        ...(isDark ? [oneDark] : []),
        EditorView.domEventHandlers({
          paste: (event, view) => {
            const files = event.clipboardData?.files;
            if (files && files.length > 0 && files[0].type.startsWith('image/')) {
              event.preventDefault();
              uploadAndInsertImage(files[0]);
              return true;
            }
            if (softBreakRef.current) {
              const txt = event.clipboardData?.getData('text/plain');
              if (txt && txt.includes('\n')) {
                event.preventDefault();
                const padded = applySoftLineBreakToText(txt);
                const { from, to } = view.state.selection.main;
                view.dispatch({
                  changes: { from, to, insert: padded },
                  selection: { anchor: from + padded.length },
                });
                return true;
              }
            }
            return false;
          },
          drop: (event) => {
            const files = event.dataTransfer?.files;
            if (files && files.length > 0 && files[0].type.startsWith('image/')) {
              event.preventDefault();
              uploadAndInsertImage(files[0]);
              return true;
            }
            return false;
          },
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const docStr = update.state.doc.toString();
            onChange(docStr);
            const pos = update.state.selection.main.head;
            const line = update.state.doc.lineAt(pos);
            const before = line.text.slice(0, pos - line.from);
            const m = before.match(/(?:^|\s)\/([a-zA-Z0-9\u4e00-\u9fff-]*)$/);
            if (m) {
              setSlashOpen(true);
              setSlashQuery(m[1] || '');
            } else {
              setSlashOpen(false);
            }
          }
          if (update.selectionSet) {
            const sel = update.state.selection.main;
            if (!sel.empty) {
              setSelectedText(update.state.sliceDoc(sel.from, sel.to).trim());
            } else {
              setSelectedText('');
            }
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: cmHostRef.current });
    cmViewRef.current = view;
    return () => {
      view.destroy();
      cmViewRef.current = null;
    };
  }, [mode]);

  // Sync external value updates (e.g., AI Polish apply, Revision restore, Template load) into CodeMirror
  useEffect(() => {
    if (mode === 'source' && cmViewRef.current) {
      const current = cmViewRef.current.state.doc.toString();
      if (current !== value) {
        cmViewRef.current.dispatch({
          changes: { from: 0, to: current.length, insert: value },
        });
      }
    }
  }, [value, mode]);

  // Live Preview HTML & Mermaid SVG rendering
  const previewHtml = useMemo(
    () => (mode === 'source' && showPreview ? renderMarkdownPreview(value) : ''),
    [mode, showPreview, value],
  );

  useEffect(() => {
    if (!previewRef.current || !previewHtml) return;
    const nodes = previewRef.current.querySelectorAll<HTMLElement>('.vb-mermaid-block[data-mermaid]');
    if (!nodes.length) return;
    let cancelled = false;
    import('mermaid')
      .then(async (mod) => {
        if (cancelled) return;
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default',
          securityLevel: 'strict',
        });
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          const code = decodeURIComponent(el.getAttribute('data-mermaid') || '');
          try {
            const { svg } = await mermaid.render(`vb-mmd-${Date.now()}-${i}`, code);
            if (!cancelled) el.innerHTML = svg;
          } catch {
            // keep raw fallback
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [previewHtml]);

  const insertSnippet = (snippet: string, stripSlashTrigger = false) => {
    if (mode === 'source' && cmViewRef.current) {
      const view = cmViewRef.current;
      const pos = view.state.selection.main.head;
      let from = pos;
      if (stripSlashTrigger) {
        const line = view.state.doc.lineAt(pos);
        const before = line.text.slice(0, pos - line.from);
        const m = before.match(/\/[a-zA-Z0-9\u4e00-\u9fff-]*$/);
        if (m) from = pos - m[0].length;
      }
      view.dispatch({
        changes: { from, to: pos, insert: snippet },
        selection: { anchor: from + snippet.length },
      });
      view.focus();
    } else if (mode === 'rich' && tiptapEditor) {
      if (stripSlashTrigger) {
        const { from } = tiptapEditor.state.selection;
        const textBefore = tiptapEditor.state.doc.textBetween(Math.max(0, from - 24), from, '\n');
        const m = textBefore.match(/\/[a-zA-Z0-9\u4e00-\u9fff-]*$/);
        if (m) {
          tiptapEditor
            .chain()
            .focus()
            .deleteRange({ from: from - m[0].length, to: from })
            .insertContent(markdownToTiptapHtml(snippet))
            .run();
          return;
        }
      }
      tiptapEditor.chain().focus().insertContent(markdownToTiptapHtml(snippet)).run();
    } else {
      onChange(`${valueRef.current}\n${snippet}`);
    }
  };

  const handleSlashSelect = (item: SlashCommandItem) => {
    setSlashOpen(false);
    setSlashQuery('');
    if (item.aiAction) {
      // Remove the /trigger first
      if (mode === 'source' && cmViewRef.current) {
        const view = cmViewRef.current;
        const pos = view.state.selection.main.head;
        const line = view.state.doc.lineAt(pos);
        const before = line.text.slice(0, pos - line.from);
        const m = before.match(/\/[a-zA-Z0-9\u4e00-\u9fff-]*$/);
        if (m) {
          view.dispatch({ changes: { from: pos - m[0].length, to: pos, insert: '' } });
        }
      }
      onSlashAi(item.aiAction, item.aiInstruction);
      return;
    }
    if (item.snippet) {
      insertSnippet(item.snippet, true);
    }
  };

  const handleTransferRemote = async () => {
    setTransferring(true);
    try {
      const res = await api.transferRemoteImages({ content: value, markdown: value });
      if (res?.statusCode === 200) {
        const updated = res.data?.content ?? res.data?.markdown ?? value;
        const count = res.data?.transferredCount ?? res.data?.count ?? 0;
        if (updated !== value) onChange(updated);
        toast.success(count > 0 ? `已转存 ${count} 张外链图片到图床` : '未发现需要转存的外链图片');
      } else {
        toast.error(res?.message || '转存失败');
      }
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div
      data-testid="dual-mode-editor"
      data-editor-mode={mode}
      className="relative flex flex-1 flex-col min-h-0 min-w-0 bg-card"
    >
      {/* Formatting & Mode Toolbar (Sticky, Mobile-Friendly) */}
      <div
        data-testid="editor-toolbar"
        className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/95 backdrop-blur px-3 py-2"
      >
        {/* Left: Mode Switcher (Source vs Rich Text) */}
        <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
          <button
            type="button"
            data-testid="mode-source-btn"
            onClick={() => { setMode('source'); setReading(false); }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer',
              mode === 'source'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{t('editorSource')}</span>
          </button>
          <button
            type="button"
            data-testid="mode-rich-btn"
            onClick={() => setMode('rich')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer',
              mode === 'rich'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>{t('editorRich')}</span>
          </button>
        </div>

        {/* Middle: Quick Formatting & Slash / Image / SoftBreak */}
        <div className="vb-format-tools flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            title="Slash Commands (/)"
            data-testid="toolbar-slash-btn"
            onClick={() => setSlashOpen((v) => !v)}
          >
            <Slash className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Bold"
            onClick={() =>
              mode === 'rich' && tiptapEditor
                ? tiptapEditor.chain().focus().toggleBold().run()
                : insertSnippet('**加粗文本**')
            }
          >
            <Bold className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Italic"
            onClick={() =>
              mode === 'rich' && tiptapEditor
                ? tiptapEditor.chain().focus().toggleItalic().run()
                : insertSnippet('*斜体文本*')
            }
          >
            <Italic className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Heading 2"
            onClick={() =>
              mode === 'rich' && tiptapEditor
                ? tiptapEditor.chain().focus().toggleHeading({ level: 2 }).run()
                : insertSnippet('\n## 章节标题\n')
            }
          >
            <Heading2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Bullet List"
            onClick={() =>
              mode === 'rich' && tiptapEditor
                ? tiptapEditor.chain().focus().toggleBulletList().run()
                : insertSnippet('\n- 列表项\n')
            }
          >
            <List className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Table"
            onClick={() =>
              insertSnippet('\n| 列 1 | 列 2 |\n| --- | --- |\n| 内容 A | 内容 B |\n')
            }
          >
            <Table2 className="h-3.5 w-3.5" />
          </Button>

          <div className="mx-1 h-4 w-px bg-border" />

          <Button
            size="sm"
            variant="ghost"
            data-testid="toolbar-upload-img-btn"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{uploading ? '上传中' : t('editorUploadImg')}</span>
          </Button>
          <input
            ref={fileInputRef}
            data-testid="editor-image-file-input"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadAndInsertImage(f);
              e.target.value = '';
            }}
          />

          <Button
            size="sm"
            variant="ghost"
            data-testid="toolbar-transfer-imgs-btn"
            disabled={transferring}
            onClick={handleTransferRemote}
          >
            <CloudDownload className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t('editorTransferImgs')}</span>
          </Button>

          <Button
            size="sm"
            variant={softBreak ? 'secondary' : 'ghost'}
            data-testid="toolbar-soft-break-btn"
            data-active={String(softBreak)}
            onClick={toggleSoftBreak}
            title="软换行（回车自动补行末双空格）"
          >
            <WrapText className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t('editorSoftBreak')}</span>
          </Button>
        </div>

        {/* Right: Source View Layout Switcher */}
        {mode === 'source' && narrow && (
          <Button size="sm" data-testid="mobile-preview" aria-pressed={reading}
            variant={reading ? 'secondary' : 'outline'} onClick={() => setReading(!reading)}>
            <Eye className="h-3.5 w-3.5" />
            {t(reading ? 'resumeWriting' : 'editorPreview')}
          </Button>
        )}
        {mode === 'source' && !narrow && (
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant={sourceLayout === 'split' ? 'secondary' : 'ghost'}
              data-testid="layout-split-btn"
              onClick={() => setSourceLayout('split')}
              title={t('editorSplit')}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant={sourceLayout === 'editor' ? 'secondary' : 'ghost'}
              data-testid="layout-source-only-btn"
              onClick={() => setSourceLayout('editor')}
              title="纯源码"
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant={sourceLayout === 'focus' ? 'secondary' : 'ghost'}
              data-testid="layout-focus-btn"
              onClick={() => setSourceLayout(sourceLayout === 'focus' ? 'split' : 'focus')}
              title={t('editorFocus')}
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Selection Floating Inline AI Bar */}
      {selectedText && (
        <div
          data-testid="selection-ai-bar"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/25 bg-indigo-500/8 px-3 py-1.5 text-xs"
        >
          <span className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            已选中 {selectedText.length} 字 · Inline AI：
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: 'polish', label: '润色' },
              { id: 'concise', label: '精简' },
              { id: 'expand', label: '扩写' },
              { id: 'translate_en', label: '译英文' },
              { id: 'custom', label: '自定义' },
            ].map((act) => (
              <Button
                key={act.id}
                size="sm"
                variant="outline"
                data-inline-ai={act.id}
                className="h-6 px-2 text-[11px]"
                onClick={() => onSelectionAi(selectedText, act.id)}
              >
                {act.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Slash Command Floating Menu */}
      <SlashMenu
        open={slashOpen}
        query={slashQuery}
        onSelect={handleSlashSelect}
        onClose={() => setSlashOpen(false)}
      />

      {/* Editor Workspace */}
      {mode === 'source' ? (
        <div
          className={cn(
            'flex-1 grid min-h-0 min-w-0 grid-rows-1 overflow-hidden',
            sourceLayout === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1',
          )}
        >
          <div
            className={cn(
              'h-full min-h-0 min-w-0 overflow-hidden p-3',
              previewOnly && 'hidden',
              sourceLayout === 'split' && 'md:border-r border-border',
              sourceLayout === 'focus' && 'max-w-3xl mx-auto w-full',
            )}
          >
            <div ref={cmHostRef} data-testid="codemirror-editor" className="h-full min-h-0" />
          </div>
          {showPreview && (
            <div
              ref={previewRef}
              data-testid="markdown-preview"
              className="vb-preview h-full min-h-0 min-w-0 overflow-y-auto overscroll-contain p-4 md:p-6 bg-background/40"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          )}
        </div>
      ) : (
        <div
          data-testid="tiptap-editor"
          className="vb-tiptap flex-1 min-h-0 overflow-y-auto overscroll-contain max-w-4xl mx-auto w-full"
        >
          <EditorContent editor={tiptapEditor} />
        </div>
      )}
    </div>
  );
}
