import { useStudio } from '@/lib/studio';
import { defaultKeymap, history, historyKeymap, undo, redo } from '@codemirror/commands';
import { markdown as cmMarkdown } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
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
import 'katex/dist/katex.min.css';
import {
  Check,
  Code2,
  Columns2,
  Eye,
  FileText,
  ListTree,
  Maximize2,
  Minimize2,
  PanelLeft,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { FormattingTools, type EditorAction } from './FormattingTools';
import { ImageActions } from './ImageActions';
import { imageMarkdown } from '@/lib/useCopyImage';
import { VanBlogCallout } from './Callout';
import { documentOutline, formatSource, insertCallout } from './sourceCommands';
import { useScrollSync } from './useScrollSync';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';

import { useAdminLocale } from '@/lib/i18n';
import { markdownToTiptapHtml, renderMarkdownPreview, tiptapHtmlToMarkdown } from '@/lib/markdownCodec';
import { applySoftLineBreakToText, cn, countMarkdownWords } from '@/lib/utils';
import { SlashCommandItem, SlashMenu } from './SlashMenu';

const VanBlogMoreDivider = Node.create({
  name: 'vanblogMoreDivider',
  priority: 1000,
  group: 'block',
  atom: true,
  parseHTML() {
    return [{ tag: 'hr[data-vanblog-more="true"]' }];
  },
  renderHTML() {
    return ['hr', { 'data-vanblog-more': 'true', class: 'vb-more-divider' }];
  },
});

export type EditorMode = 'source' | 'rich';
export type SourceLayout = 'split' | 'editor' | 'preview';

const SOFT_BREAK_KEY = 'vanblog_editor_soft_break';

export function DualModeEditor({
  initialPreview = false,
  status,
  feedback,
  disabled,
  value,
  onChange,
  onSelectionAi,
  onSlashAi,
}: {
  initialPreview?: boolean;
  status: string;
  feedback: React.ReactNode;
  disabled: boolean;
  value: string;
  onChange: (next: string) => void;
  onSelectionAi: (selectedText: string, action: string, replace: (result: string) => boolean) => void;
  onSlashAi: (action: string, instruction?: string) => void;
}) {
  const { t } = useAdminLocale();
  const [mode, setMode] = useState<EditorMode>('source');
  const host = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 768);
  const [focus, setFocus] = useState(false);
  const [sync, setSync] = useState(true);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [lineNumber, setLineNumber] = useState(1);
  const outline = useMemo(() => (outlineOpen ? documentOutline(value) : []), [outlineOpen, value]);
  const words = useMemo(() => countMarkdownWords(value), [value]);
  useEffect(() => {
    const resize = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 740));
    resize.observe(host.current);
    return () => resize.disconnect();
  }, []);
  const [reading, setReading] = useState(initialPreview && narrow);
  const [sourceLayout, setSourceLayout] = useState<SourceLayout>(initialPreview ? 'preview' : 'split');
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

  const previewOnly = mode === 'source' && (narrow ? reading : sourceLayout === 'preview');
  // Avoid parsing a second full document on paste or on every keystroke.
  // Saving and local backups always use the full current source.
  const longDocument = value.length >= 50000;
  const [liveLongPreview, setLiveLongPreview] = useState(false);
  const paused = longDocument && !liveLongPreview;
  const split = mode === 'source' && !narrow && sourceLayout === 'split' && !paused;
  const [settled, setSettled] = useState('');
  useEffect(() => {
    if (!longDocument || !split) {
      setSettled('');
      return;
    }
    const timer = window.setTimeout(() => setSettled(value), 450);
    return () => window.clearTimeout(timer);
  }, [value, longDocument, split]);
  const showPreview = previewOnly || split;
  useEffect(() => {
    if (!focus) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !document.querySelector('[role="dialog"],[role="menu"]')
      )
        setFocus(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus]);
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
  const richMarkdown = useRef<string | null>(null);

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

  const { msg, manager } = useStudio();
  const sourceActive = useRef(true);
  sourceActive.current = mode === 'source';
  const richRef = useRef<ReturnType<typeof useEditor>>(null);
  // Upload image helper shared by toolbar button, paste, and drag-and-drop
  const uploadAndInsertImage = useCallback(
    async (file: File) => {
      const attachment = manager && /\.(mp4|pdf|zip|docx|xlsx)$/i.test(file.name);
      if (
        attachment &&
        !confirm(
          msg(
            '附件链接可公开访问，继续上传？',
            '附件連結可公開存取，繼續上傳？',
            'Anyone with the attachment URL can open it. Upload?',
          ),
        )
      )
        return;
      setUploading(true);
      try {
        const res = attachment ? await api.uploadAttachment(file) : await api.uploadImg(file, true);
        const url = res?.data?.src || res?.data?.url;
        if (!url || res?.statusCode !== 200) {
          toast.error(res?.message || '图片上传失败（仅支持合法 PNG/JPEG/GIF/WebP/AVIF）');
          return;
        }
        const alt = file.name.replace(/\.[^.]+$/, '') || 'image';
        const snippet = attachment
          ? '[' + alt.replace(/[\\\[\]\r\n]/g, '') + '](' + url + ')'
          : imageMarkdown(alt, url);
        if (sourceActive.current && cmViewRef.current) {
          const view = cmViewRef.current;
          const pos = view.state.selection.main.head;
          view.dispatch({
            changes: { from: pos, to: pos, insert: snippet },
            selection: { anchor: pos + snippet.length },
            scrollIntoView: true,
          });
          view.focus();
        } else if (richRef.current) {
          if (attachment)
            richRef.current
              .chain()
              .focus()
              .insertContent({
                type: 'text',
                text: alt,
                marks: [{ type: 'link', attrs: { href: url } }],
              })
              .run();
          else richRef.current.chain().focus().setImage({ src: url, alt }).run();
        } else {
          onChange(`${valueRef.current}\n\n${snippet}\n`);
        }
        try {
          const markdown = attachment
            ? snippet
            : imageMarkdown('', new URL(url, location.origin).href);
          await navigator.clipboard.writeText(markdown);
          toast.success(t('uploadedAndCopied'));
        } catch {
          toast.success(t('uploadedOnly'));
        }
      } catch {
        toast.error('图片上传失败');
      } finally {
        setUploading(false);
      }
    },
    [onChange, manager, t],
  );

  const uploadClipboard = async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((mime) => /^image\/(png|jpeg|webp|gif|avif)$/.test(mime));
        if (!type) continue;
        const blob = await item.getType(type);
        await uploadAndInsertImage(new File([blob], 'clipboard.' + type.split('/')[1], { type }));
        return;
      }
      toast.warning(t('noClipboardImage'));
    } catch {
      toast.error(t('pasteInstead'));
    }
  };

  // TipTap Rich Text Editor
  const tiptapEditor = useEditor({
    extensions: [
      VanBlogMoreDivider,
      VanBlogCallout,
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
        placeholder: t('writingPlaceholder'),
      }),
    ],
    content: '',
    editorProps: {
      handlePaste(_view, event) {
        const file = event.clipboardData?.files[0];
        if (!file?.type.startsWith('image/')) return false;
        void uploadAndInsertImage(file);
        return true;
      },
      handleDrop(_view, event) {
        const file = event.dataTransfer?.files[0];
        if (!file?.type.startsWith('image/')) return false;
        void uploadAndInsertImage(file);
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      const md = tiptapHtmlToMarkdown(editor.getHTML());
      richMarkdown.current = md;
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

  richRef.current = tiptapEditor;

  // Do not serialize the whole document twice per keystroke. Loading the
  // initial source must not create an undo step that clears the article.
  useEffect(() => {
    if (mode !== 'rich' || !tiptapEditor || value === richMarkdown.current) return;
    tiptapEditor
      .chain()
      .setContent(markdownToTiptapHtml(value), false)
      .setMeta('addToHistory', richMarkdown.current !== null)
      .run();
    richMarkdown.current = value;
  }, [mode, value, tiptapEditor]);

  // Keep CodeMirror mounted across view changes to preserve selection, scroll and undo.
  useEffect(() => {
    if (!cmHostRef.current) return;
    const theme = new Compartment();
    const highlight = () =>
      document.documentElement.classList.contains('dark')
        ? oneDark
        : syntaxHighlighting(defaultHighlightStyle);

    const enterHandler = keymap.of([
      {
        key: 'Enter',
        run: (view) => {
          if (!softBreakRef.current) return false;
          const { head } = view.state.selection.main;
          const line = view.state.doc.lineAt(head);
          const trimmed = line.text.trim();
          const inFence =
            (view.state.doc.sliceString(0, line.from).match(/^(`{3,}|~{3,})/gm) || []).length % 2 === 1;
          if (inFence || !trimmed || /^#{1,6}\s/.test(trimmed) || /  $/.test(line.text) || head !== line.to) {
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
        keymap.of([
          { key: 'Mod-b', run: (view) => formatSource(view, 'bold') },
          { key: 'Mod-i', run: (view) => formatSource(view, 'italic') },
          { key: 'Mod-k', run: (view) => formatSource(view, 'link') },
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        cmMarkdown({ codeLanguages: languages }),
        cmPlaceholder(t('writingPlaceholder')),
        EditorView.lineWrapping,
        theme.of(highlight()),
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
          if (!sourceActive.current) return;
          if (update.docChanged || update.selectionSet) {
            setLineNumber(update.state.doc.lineAt(update.state.selection.main.head).number);
          }
          if (update.docChanged) {
            const docStr = update.state.doc.toString();
            onChange(docStr);
            const pos = update.state.selection.main.head;
            const line = update.state.doc.lineAt(pos);
            const before = update.state.sliceDoc(Math.max(line.from, pos - 64), pos);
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
    const observer = new MutationObserver(() => view.dispatch({ effects: theme.reconfigure(highlight()) }));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      view.destroy();
      cmViewRef.current = null;
    };
  }, []);

  useScrollSync(sync && split, cmViewRef, previewRef);

  // Sync external value updates (e.g., AI Polish apply, Revision restore, Template load) into CodeMirror
  useEffect(() => {
    if (mode === 'source' && cmViewRef.current) {
      cmViewRef.current.requestMeasure();
      const current = cmViewRef.current.state.doc.toString();
      if (current !== value) {
        cmViewRef.current.dispatch({
          changes: { from: 0, to: current.length, insert: value },
        });
      }
    }
  }, [value, mode, previewOnly]);

  // Live Preview HTML & Mermaid SVG rendering
  const copyLabel = t('copyCode');
  const previewSource = longDocument && split ? settled : value;
  const previewHtml = useMemo(
    () => (mode === 'source' && showPreview ? renderMarkdownPreview(previewSource, copyLabel) : ''),
    [mode, showPreview, previewSource, copyLabel],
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
        if (m) {
          from = pos - m[0].length;
          if (from > line.from) snippet = '\n\n' + snippet.trimStart();
        }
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
    if (item.aiAction || item.id === 'more') {
      if (mode === 'rich' && tiptapEditor) {
        const { $from, from } = tiptapEditor.state.selection;
        const trigger = $from.parent.textBetween(0, $from.parentOffset).match(/\/[\w\u4e00-\u9fff-]*$/);
        if (trigger) tiptapEditor.commands.deleteRange({ from: from - trigger[0].length, to: from });
      }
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
      if (item.id === 'more') format('more');
      else onSlashAi(item.aiAction, item.aiInstruction);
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
        const count = res.data?.transferred?.length ?? res.data?.transferredCount ?? res.data?.count ?? 0;
        if (updated !== value && valueRef.current !== value) {
          toast.warning(t('transferChanged'));
          return;
        }
        const failed = res.data?.failed?.length || 0;
        if (failed) toast.error(t('transferFailed').replace('{count}', String(failed)));
        if (updated !== value) onChange(updated);
        if (count || !failed)
          toast.success(count ? t('transferred').replace('{count}', String(count)) : t('nothingToTransfer'));
      } else {
        toast.error(res?.message || t('transferError'));
      }
    } catch {
      toast.error(t('transferError'));
    } finally {
      setTransferring(false);
    }
  };

  const format = (action: EditorAction) => {
    if (action === 'table') {
      if (mode === 'rich') tiptapEditor?.chain().focus().insertTable({ rows: 3, cols: 2 }).run();
      else insertSnippet('\n| A | B |\n| --- | --- |\n|   |   |\n');
      return;
    }
    if (mode === 'source') {
      const view = cmViewRef.current;
      if (!view) return;
      if (action === 'undo' || action === 'redo') {
        (action === 'undo' ? undo : redo)(view);
        view.focus();
      } else formatSource(view, action);
      return;
    }
    if (!tiptapEditor) return;
    const chain = tiptapEditor.chain().focus();
    switch (action) {
      case 'undo':
        return chain.undo().run();
      case 'redo':
        return chain.redo().run();
      case 'bold':
        return chain.toggleBold().run();
      case 'italic':
        return chain.toggleItalic().run();
      case 'strike':
        return chain.toggleStrike().run();
      case 'heading':
        return chain.toggleHeading({ level: 2 }).run();
      case 'bullet':
        return chain.toggleBulletList().run();
      case 'ordered':
        return chain.toggleOrderedList().run();
      case 'quote':
        return chain.toggleBlockquote().run();
      case 'code':
        return chain.toggleCode().run();
      case 'fence':
        return chain.toggleCodeBlock().run();
      case 'more': {
        let existing: number | undefined;
        tiptapEditor.state.doc.descendants((node, pos) => {
          if (node.type.name === 'vanblogMoreDivider' && existing === undefined) existing = pos;
        });
        let pos = tiptapEditor.state.selection.to;
        if (existing !== undefined) {
          chain.deleteRange({ from: existing, to: existing + 1 });
          if (pos > existing) pos--;
        }
        return chain.insertContentAt(pos, { type: 'vanblogMoreDivider' }).run();
      }
      case 'link': {
        const href = window.prompt(t('linkPrompt'), tiptapEditor.getAttributes('link').href || 'https://');
        if (href === null) return;
        if (!href) return chain.extendMarkRange('link').unsetLink().run();
        if (tiptapEditor.state.selection.empty && !tiptapEditor.isActive('link')) {
          return chain
            .insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
            .run();
        }
        return chain.extendMarkRange('link').setLink({ href }).run();
      }
    }
  };

  function switchMode(next: EditorMode) {
    setSelectedText('');
    setSlashOpen(false);
    setMode(next);
    setReading(false);
    if (previewOnly && !narrow) setSourceLayout('editor');
  }

  function jump(pos: number, index: number) {
    const view = cmViewRef.current;
    if (mode === 'rich') {
      tiptapEditor?.view.dom.querySelectorAll('h1,h2,h3,h4,h5,h6')[index]?.scrollIntoView({ block: 'start' });
    } else if (previewOnly) {
      previewRef.current?.querySelectorAll('h1,h2,h3,h4,h5,h6')[index]?.scrollIntoView({ block: 'start' });
    } else if (view) {
      view.dispatch({
        selection: { anchor: pos },
        effects: EditorView.scrollIntoView(pos, { y: 'start', yMargin: 16 }),
      });
      view.focus();
    }
  }

  function openSelectionAi(action: string) {
    const view = cmViewRef.current;
    if (mode === 'source' && view) {
      const selection = view.state.selection.main;
      const before = view.state.doc;
      const raw = before.sliceString(selection.from, selection.to);
      if (raw.trim() !== selectedText) return;
      const from = selection.from + raw.indexOf(selectedText);
      const to = from + selectedText.length;
      onSelectionAi(selectedText, action, (result) => {
        if (!view.state.doc.eq(before)) return false;
        view.dispatch({
          changes: { from, to, insert: result },
          selection: { anchor: from + result.length },
          scrollIntoView: true,
        });
        return true;
      });
    } else if (tiptapEditor) {
      const { from, to } = tiptapEditor.state.selection;
      const before = tiptapEditor.state.doc;
      const raw = before.textBetween(from, to, '\n');
      if (raw.trim() !== selectedText) return;
      const range = {
        from: from + raw.length - raw.trimStart().length,
        to: to - (raw.length - raw.trimEnd().length),
      };
      onSelectionAi(selectedText, action, (result) => {
        if (!before.eq(tiptapEditor.state.doc)) return false;
        const html = markdownToTiptapHtml(result).trim();
        // Keep an inline edit inside the original paragraph.
        const single = /^<p>((?:(?!<\/p>)[\s\S])*)<\/p>$/.exec(html);
        return tiptapEditor
          .chain()
          .insertContentAt(range, single ? single[1] : html)
          .run();
      });
    }
  }

  return (
    <div
      ref={host}
      data-testid="dual-mode-editor"
      data-editor-mode={mode}
      data-focus={focus}
      inert={disabled}
      className="relative flex flex-1 flex-col min-h-0 min-w-0 bg-card"
    >
      <div
        data-testid="editor-toolbar"
        className="vb-toolbar flex shrink-0 items-center gap-3 border-b border-border px-3 py-2"
      >
        <div className="vb-mode flex shrink-0 items-center rounded-lg bg-muted p-0.5">
          {(['source', 'rich'] as const).map((item) => (
            <button
              key={item}
              data-testid={'mode-' + item + '-btn'}
              aria-pressed={mode === item && !previewOnly}
              onClick={() => switchMode(item)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground"
            >
              {item === 'source' ? <Code2 /> : <FileText />}
              {t(item === 'source' ? 'editorSource' : 'editorRich')}
            </button>
          ))}
        </div>
        {!previewOnly && (
          <FormattingTools
            run={format}
            slash={() => {
              setSlashQuery('');
              setSlashOpen((v) => !v);
            }}
            upload={() => fileInputRef.current?.click()}
            clipboard={uploadClipboard}
            transfer={handleTransferRemote}
            emoji={(symbol) => {
              if (mode === 'rich') tiptapEditor?.chain().focus().insertContent(symbol).run();
              else {
                const view = cmViewRef.current;
                if (!view) return;
                view.dispatch(view.state.replaceSelection(symbol), { scrollIntoView: true });
                view.focus();
              }
            }}
            callout={(kind, title) => {
              if (mode === 'source')
                insertCallout(cmViewRef.current, kind, title, t('calloutText'));
              else if (tiptapEditor?.isActive('vanblogCallout')) {
                tiptapEditor
                  .chain()
                  .focus()
                  .updateAttributes('vanblogCallout', { kind, title })
                  .run();
              } else tiptapEditor?.chain().focus().wrapIn('vanblogCallout', { kind, title }).run();
            }}
            softBreak={softBreak}
            toggleSoftBreak={toggleSoftBreak}
            uploading={uploading}
            transferring={transferring}
            source={mode === 'source'}
          />
        )}
        <input
          ref={fileInputRef}
          data-testid="editor-image-file-input"
          type="file"
          accept={manager ? 'image/*,.pdf,.mp4,.zip,.docx,.xlsx' : 'image/*'}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadAndInsertImage(file);
            e.target.value = '';
          }}
        />
        <div className="vb-views ml-auto flex shrink-0 items-center">
          {mode === 'source' && narrow && (
            <Button
              size="sm"
              data-testid="mobile-preview"
              aria-pressed={reading}
              variant={reading ? 'secondary' : 'ghost'}
              onClick={() => setReading(!reading)}
            >
              <Eye />
              {t(reading ? 'resumeWriting' : 'editorPreview')}
            </Button>
          )}
          {mode === 'source' &&
            !narrow &&
            (
              [
                ['editor', PanelLeft, 'source-only', 'sourceOnly'],
                ['split', Columns2, 'split', 'editorSplit'],
                ['preview', Eye, 'preview', 'editorPreview'],
              ] as const
            ).map(([layout, Icon, test, label]) => (
              <Button
                key={layout}
                size="icon"
                variant="ghost"
                aria-pressed={
                  (paused && sourceLayout === 'split' ? 'editor' : sourceLayout) === layout
                }
                data-testid={'layout-' + test + '-btn'}
                onClick={() => {
                  if (longDocument) setLiveLongPreview(layout === 'split');
                  setSourceLayout(layout);
                  setSlashOpen(false);
                }}
                title={t(label)}
                aria-label={t(label)}
              >
                <Icon />
              </Button>
            ))}
          <Button
            size="icon"
            variant="ghost"
            aria-pressed={focus}
            data-testid="layout-focus-btn"
            onClick={() => setFocus((v) => !v)}
            title={t(focus ? 'exitFocus' : 'editorFocus')}
            aria-label={t(focus ? 'exitFocus' : 'editorFocus')}
          >
            {focus ? <Minimize2 /> : <Maximize2 />}
          </Button>
        </div>
      </div>

      {mode === 'source' && !narrow && paused && sourceLayout === 'split' && (
        <div
          className="px-3 py-1 text-xs border-b text-muted-foreground"
          data-testid="long-document"
        >
          {msg(
            '长文已暂停实时预览。可点分栏恢复，或单独预览全文。',
            '長文已暫停即時預覽。可點分欄恢復，或單獨預覽全文。',
            'Live preview paused for long text. Choose Split to resume or Preview to read.',
          )}
        </div>
      )}

      {/* Selection Floating Inline AI Bar */}
      {selectedText && !previewOnly && (
        <div
          data-testid="selection-ai-bar"
          className="vb-selection flex items-center gap-2 rounded-lg border border-border bg-card p-1 text-xs shadow-md"
        >
          <span className="hidden items-center gap-1 px-2 text-muted-foreground sm:flex">
            <Sparkles className="h-3.5 w-3.5" />
            {selectedText.length} {t('selected')}
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {['polish', 'concise', 'expand', 'translate_en', 'custom'].map((act) => (
              <Button
                key={act}
                size="sm"
                variant="ghost"
                data-inline-ai={act}
                className="h-6 px-2 text-[11px]"
                onClick={() => openSelectionAi(act)}
              >
                {t('selection_' + act)}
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

      <div
        className={cn(
          'min-h-0 flex-1 overflow-hidden',
          mode !== 'source' ? 'hidden' : split ? 'grid grid-cols-2 grid-rows-1' : 'flex',
        )}
      >
        <div
          className={cn(
            'min-h-0 min-w-0 flex-1 overflow-hidden',
            previewOnly && 'hidden',
            split ? 'border-r border-border' : 'mx-auto max-w-4xl',
          )}
        >
          <div ref={cmHostRef} data-testid="codemirror-editor" className="h-full min-h-0" />
        </div>
        {showPreview && (
          <div
            ref={previewRef}
            data-testid="markdown-preview"
            onClick={async (event) => {
              const button = (event.target as Element).closest('.vb-copy-code');
              if (!button) return;
              const lines = button.closest('.vb-code-block')?.querySelectorAll('.vb-line-content');
              if (!lines?.length) return;
              try {
                await navigator.clipboard.writeText(
                  Array.from(lines, (line) => line.textContent).join('\n'),
                );
                toast.success(t('copiedCode'));
              } catch {
                toast.error(t('clipboardError'));
              }
            }}
            className={cn(
              'vb-preview min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain',
              previewOnly && 'mx-auto max-w-4xl',
            )}
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        )}
      </div>
      {mode === 'rich' && (
        <div
          data-testid="tiptap-editor"
          className="vb-tiptap min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <EditorContent editor={tiptapEditor} />
        </div>
      )}
      <ImageActions host={host} />
      <footer className="vb-writing-status flex shrink-0 items-center gap-3 border-t border-border px-3 py-1 text-xs tabular-nums text-muted-foreground">
        <Dropdown.Root open={outlineOpen} onOpenChange={setOutlineOpen}>
          <Dropdown.Trigger asChild>
            <Button
              size="sm"
              variant="ghost"
              data-testid="editor-outline"
              title={t('outline')}
              className="h-7 gap-1 px-1 text-muted-foreground"
            >
              <ListTree className="size-4" />
              {t('outline')}
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Portal>
            <Dropdown.Content
              align="start"
              side="top"
              sideOffset={8}
              className="z-50 max-h-[min(55dvh,24rem)] w-72 max-w-[90vw] overflow-y-auto overscroll-contain rounded-lg border border-border bg-card p-1 text-sm shadow-lg"
            >
              {!outline.length && (
                <div className="p-3 text-xs text-muted-foreground">{t('emptyOutline')}</div>
              )}
              {outline.map(({ pos, level, title }, index) => (
                <Dropdown.Item
                  key={pos}
                  onSelect={() => jump(pos, index)}
                  className="cursor-pointer truncate rounded-md py-2 pr-2 outline-none data-highlighted:bg-muted"
                  style={{ paddingLeft: 12 + (level - 1) * 12 }}
                >
                  {title}
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown.Portal>
        </Dropdown.Root>
        <span>
          {words} {t('wordUnit')}
        </span>
        {mode === 'source' && !previewOnly && (
          <span className="vb-line-status">
            {t('lineNumber')} {lineNumber}
          </span>
        )}
        <span
          className="ml-auto inline-flex items-center gap-1"
          data-testid="writing-status"
          role="status"
        >
          {status === t('serverSaved') && <Check className="size-3.5" />}
          {status}
        </span>
        {split && (
          <Button
            variant="ghost"
            size="sm"
            data-testid="scroll-sync"
            aria-pressed={sync}
            onClick={() => setSync((v) => !v)}
            className="h-7 gap-1 px-1 text-muted-foreground aria-pressed:text-[#275adb] dark:aria-pressed:text-[#a8c0ff]"
          >
            <RefreshCw className="size-3.5" />
            {t('scrollSync')}
          </Button>
        )}
        {feedback}
      </footer>
    </div>
  );
}
