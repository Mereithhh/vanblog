import { translator } from '@/lib/writingKit';
import { LocalStart } from './LocalStart';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  ArrowDown,
  Bot,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CornerDownLeft,
  GripVertical,
  History,
  Layers,
  Loader2,
  Maximize2,
  MessageSquare,
  MessageSquarePlus,
  Minimize2,
  PanelLeft,
  PanelRight,
  Pencil,
  PenLine,
  Plug,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Wrench,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AgentRunPhase,
  AgentSessionSummary,
  DEFAULT_DOCK_WIDTH,
  ToolTrace,
  useAgentSession,
} from '@/lib/agentContext';
import { AdminLocale, useAdminLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const COPY: Record<
  AdminLocale,
  {
    title: string;
    subtitle: string;
    goConfigure: string;
    clearChat: string;
    newChat: string;
    inputPlaceholder: string;
    send: string;
    stop: string;
    autoApproveOn: string;
    autoApproveOff: string;
    approvalTitle: string;
    approvalHint: string;
    approve: string;
    reject: string;
    approved: string;
    rejected: string;
    contextDraft: string;
    contextArticle: string;
    toolsBadge: string;
    externalMcp: string;
    thinkingLabel: string;
    thinkingActive: string;
    openFullscreen: string;
    dockToSide: string;
    resizeHint: string;
    skillsTitle: string;
    historyTitle: string;
    quickPromptsTitle: string;
    safetyTitle: string;
    capabilitiesTitle: string;
    hintDock: string;
    hintFullscreen: string;
    compactBtn: string;
    compactingLabel: string;
    compactCardTitle: string;
    compactCardClear: string;
    contextLabel: string;
    savedLabel: string;
    savingLabel: string;
    noSessions: string;
    searchSessions: string;
    fillPrompt: string;
    copyReply: string;
    copied: string;
    retry: string;
    scrollToBottom: string;
    busyHint: string;
    phaseConnecting: string;
    phaseThinking: string;
    phaseTool: string;
    phaseSynthesizing: string;
    phaseCompacting: string;
    stepBadge: string;
    slashCompactDesc: string;
    slashNewDesc: string;
    slashClearDesc: string;
  }
> = {
  'zh-CN': {
    title: 'VanBlog Agent',
    subtitle: '改文章、查访问量、整理草稿',
    goConfigure: '连接 AI 服务',
    clearChat: '清空对话',
    newChat: '新建对话',
    inputPlaceholder: '试试问「上个月哪几篇文章最受欢迎？」或输入 /compact 压缩记忆',
    send: '发送',
    stop: '停止',
    autoApproveOn: '修改时不再询问',
    autoApproveOff: '修改前先问我',
    approvalTitle: '确认这些改动吗？',
    approvalHint: '请先核对下面的操作。确认后，助手会修改博客或在其他服务中执行操作。',
    approve: '批准执行',
    reject: '拒绝',
    approved: '已批准执行',
    rejected: '已拒绝',
    contextDraft: '当前草稿',
    contextArticle: '当前文章',
    toolsBadge: '个内置工具',
    externalMcp: '外部 MCP',
    thinkingLabel: '思考过程',
    thinkingActive: '正在深度思考…',
    openFullscreen: '全屏工作台',
    dockToSide: '回到侧栏',
    resizeHint: '拖动调整宽度（双击还原）',
    skillsTitle: '快捷场景',
    historyTitle: '历史对话',
    quickPromptsTitle: '点击直接提问，右侧可填入编辑',
    safetyTitle: '确认策略',
    capabilitiesTitle: '可用工具',
    hintDock: 'Enter 发送 · Shift+Enter 换行 · / 命令 · ⌘J 开关',
    hintFullscreen: 'Enter 发送 · Shift+Enter 换行 · /compact 压缩记忆 · ⌘J 回到侧栏',
    compactBtn: '压缩记忆',
    compactingLabel: '正在压缩对话记忆…',
    compactCardTitle: '已压缩早期对话记忆',
    compactCardClear: '清除摘要',
    contextLabel: '上下文',
    savedLabel: '已自动保存',
    savingLabel: '保存中…',
    noSessions: '暂无历史对话，发送首条消息后会自动保存',
    searchSessions: '搜索历史对话…',
    fillPrompt: '填入输入框',
    copyReply: '复制内容',
    copied: '已复制',
    retry: '重新生成',
    scrollToBottom: '回到底部',
    busyHint: 'Agent 运行中，请稍候或先点击停止',
    phaseConnecting: '正在连接模型与工具…',
    phaseThinking: '正在思考…',
    phaseTool: '正在调用工具',
    phaseSynthesizing: '正在整理并生成回复…',
    phaseCompacting: '正在压缩早期记忆…',
    stepBadge: '步骤',
    slashCompactDesc: '将早期对话浓缩为结构化记忆，释放上下文',
    slashNewDesc: '保存当前会话并开启新对话',
    slashClearDesc: '开启空白新对话',
  },
  en: {
    title: 'VanBlog Agent',
    subtitle: 'Edit posts, check traffic and organize drafts',
    goConfigure: 'Connect AI',
    clearChat: 'Clear',
    newChat: 'New chat',
    inputPlaceholder: 'Ask “Which posts were most popular last month?” or type /compact',
    send: 'Send',
    stop: 'Stop',
    autoApproveOn: 'Apply changes automatically',
    autoApproveOff: 'Ask before changes',
    approvalTitle: 'Apply these changes?',
    approvalHint: 'Review what the assistant will do to your blog or connected services before approving.',
    approve: 'Approve & run',
    reject: 'Reject',
    approved: 'Approved',
    rejected: 'Rejected',
    contextDraft: 'Draft',
    contextArticle: 'Post',
    toolsBadge: 'built-in tools',
    externalMcp: 'ext MCP',
    thinkingLabel: 'Reasoning',
    thinkingActive: 'Reasoning…',
    openFullscreen: 'Full-screen Studio',
    dockToSide: 'Back to sidebar',
    resizeHint: 'Drag to resize (double-click to reset)',
    skillsTitle: 'Quick skills',
    historyTitle: 'History',
    quickPromptsTitle: 'Click to run, or insert into composer',
    safetyTitle: 'Approval policy',
    capabilitiesTitle: 'Available tools',
    hintDock: 'Enter send · Shift+Enter newline · / commands · ⌘J toggle',
    hintFullscreen: 'Enter send · Shift+Enter newline · /compact memory · ⌘J sidebar',
    compactBtn: 'Compact',
    compactingLabel: 'Compacting conversation memory…',
    compactCardTitle: 'Compacted earlier memory',
    compactCardClear: 'Clear summary',
    contextLabel: 'Context',
    savedLabel: 'Saved',
    savingLabel: 'Saving…',
    noSessions: 'No saved conversations yet. Send a message to auto-save.',
    searchSessions: 'Search conversations…',
    fillPrompt: 'Insert into input',
    copyReply: 'Copy',
    copied: 'Copied',
    retry: 'Retry',
    scrollToBottom: 'Jump to latest',
    busyHint: 'Agent is running — wait or click Stop first',
    phaseConnecting: 'Connecting to model & tools…',
    phaseThinking: 'Thinking…',
    phaseTool: 'Running tool',
    phaseSynthesizing: 'Synthesizing response…',
    phaseCompacting: 'Compacting memory…',
    stepBadge: 'Step',
    slashCompactDesc: 'Summarize earlier turns into compact memory',
    slashNewDesc: 'Save current thread and start a new chat',
    slashClearDesc: 'Start a fresh blank conversation',
  },
  'zh-TW': {
    title: 'VanBlog Agent',
    subtitle: '修改文章、查看瀏覽量、整理草稿',
    goConfigure: '連接 AI 服務',
    clearChat: '清空對話',
    newChat: '新建對話',
    inputPlaceholder: '試著問「上個月哪幾篇文章最受歡迎？」或輸入 /compact 壓縮記憶',
    send: '發送',
    stop: '停止',
    autoApproveOn: '修改時不再詢問',
    autoApproveOff: '修改前先問我',
    approvalTitle: '要套用這些變更嗎？',
    approvalHint: '請先檢查下方操作。確認後，助手會修改部落格或在其他服務中執行操作。',
    approve: '批准執行',
    reject: '拒絕',
    approved: '已批准執行',
    rejected: '已拒絕',
    contextDraft: '目前草稿',
    contextArticle: '目前文章',
    toolsBadge: '個內建工具',
    externalMcp: '外部 MCP',
    thinkingLabel: '思考過程',
    thinkingActive: '正在深度思考…',
    openFullscreen: '全螢幕工作台',
    dockToSide: '回到側欄',
    resizeHint: '拖曳調整寬度（雙擊還原）',
    skillsTitle: '快捷場景',
    historyTitle: '歷史對話',
    quickPromptsTitle: '點擊直接提問，右側可填入編輯',
    safetyTitle: '確認策略',
    capabilitiesTitle: '可用工具',
    hintDock: 'Enter 發送 · Shift+Enter 換行 · / 指令 · ⌘J 開關',
    hintFullscreen: 'Enter 發送 · Shift+Enter 換行 · /compact 壓縮記憶 · ⌘J 回到側欄',
    compactBtn: '壓縮記憶',
    compactingLabel: '正在壓縮對話記憶…',
    compactCardTitle: '已壓縮早期對話記憶',
    compactCardClear: '清除摘要',
    contextLabel: '上下文',
    savedLabel: '已自動儲存',
    savingLabel: '儲存中…',
    noSessions: '尚無歷史對話，發送首條訊息後會自動儲存',
    searchSessions: '搜尋歷史對話…',
    fillPrompt: '填入輸入框',
    copyReply: '複製內容',
    copied: '已複製',
    retry: '重新生成',
    scrollToBottom: '回到底部',
    busyHint: 'Agent 執行中，請稍候或先點擊停止',
    phaseConnecting: '正在連接模型與工具…',
    phaseThinking: '正在思考…',
    phaseTool: '正在呼叫工具',
    phaseSynthesizing: '正在整理並生成回覆…',
    phaseCompacting: '正在壓縮早期記憶…',
    stepBadge: '步驟',
    slashCompactDesc: '將早期對話濃縮為結構化記憶，釋放上下文',
    slashNewDesc: '儲存目前會話並開啟新對話',
    slashClearDesc: '開啟空白新對話',
  },
};

function renderSafeMarkdown(md: string): string {
  const rawHtml = marked.parse(md || '', { async: false, gfm: true, breaks: true }) as string;
  return DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['target', 'rel'],
  });
}

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatDurationMs(ms?: number): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';
  if (ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatRelativeTime(iso: string, locale: AdminLocale): string {
  try {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return locale === 'en' ? 'just now' : '刚刚';
    if (diffSec < 3600) {
      const m = Math.floor(diffSec / 60);
      return locale === 'en' ? `${m}m ago` : `${m} 分钟前`;
    }
    if (diffSec < 86400) {
      const h = Math.floor(diffSec / 3600);
      return locale === 'en' ? `${h}h ago` : `${h} 小时前`;
    }
    const d = Math.floor(diffSec / 86400);
    if (d === 1) return locale === 'en' ? 'yesterday' : '昨天';
    return new Date(iso).toLocaleDateString(locale === 'en' ? 'en-US' : 'zh-CN', {
      month: 'numeric',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

function useElapsedSeconds(active: boolean, startedAt: number | null): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active || !startedAt) {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [active, startedAt]);
  return elapsed;
}

function AgentMarkdown({
  content,
  spacious = false,
  streamingCursor = false,
}: {
  content: string;
  spacious?: boolean;
  streamingCursor?: boolean;
}) {
  const html = useMemo(() => renderSafeMarkdown(content), [content]);
  return (
    <div className="relative">
      <div
        className={cn(
          'agent-md leading-relaxed text-foreground break-words [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_h1]:text-base [&_h1]:font-semibold [&_h1]:mt-3 [&_h1]:mb-1.5 [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:mt-2.5 [&_h2]:mb-1 [&_h3]:text-[13px] [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-4 [&_ol]:my-1.5 [&_li]:my-0.5 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11.5px] [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border/70 [&_pre]:bg-card [&_pre]:p-2.5 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:my-2.5 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_table]:block [&_table]:overflow-x-auto [&_th]:border [&_th]:border-border [&_th]:bg-muted/70 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#3465ef]/50 [&_blockquote]:pl-2.5 [&_blockquote]:text-muted-foreground [&_a]:text-[#275adb] [&_a]:underline dark:[&_a]:text-[#8eb0ff]',
          spacious ? 'text-[14px]' : 'text-[13px]',
        )}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {streamingCursor && (
        <span
          aria-hidden="true"
          className="inline-block ml-0.5 h-3.5 w-1.5 align-middle rounded-xs bg-[#3465ef] dark:bg-[#729aff] animate-pulse"
        />
      )}
    </div>
  );
}

function ThinkingBlock({
  text,
  label,
  activeLabel,
  isActive = false,
}: {
  text: string;
  label: string;
  activeLabel: string;
  isActive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={cn(
        'rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
        isActive
          ? 'border-indigo-500/40 bg-indigo-500/8'
          : 'border-border/70 bg-muted/25',
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1.5 text-left text-muted-foreground hover:text-foreground cursor-pointer"
      >
        {isActive ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-indigo-500" />
        ) : (
          <Brain className="size-3.5 shrink-0 text-indigo-500" />
        )}
        <span className={cn('font-medium text-[11px]', isActive && 'text-indigo-700 dark:text-indigo-300')}>
          {isActive ? activeLabel : label}
        </span>
        <span className="text-[10px] text-muted-foreground/75 tabular-nums">
          ({text.length})
        </span>
        <span className="ml-auto">
          {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        </span>
      </button>
      {open && (
        <div className="mt-1.5 border-t border-border/60 pt-1.5 text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap break-words max-h-56 overflow-y-auto overscroll-contain">
          {text}
        </div>
      )}
    </div>
  );
}

function ToolTraceRow({ trace }: { trace: ToolTrace }) {
  const [expanded, setExpanded] = useState(false);
  const isExternal = trace.source && trace.source !== 'vanblog';
  const dur = formatDurationMs(trace.durationMs);
  return (
    <div
      className={cn(
        'rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
        trace.status === 'running'
          ? 'border-[#3465ef]/40 bg-[#3465ef]/6 dark:border-[#729aff]/40 dark:bg-[#729aff]/10'
          : 'border-border/80 bg-muted/40',
      )}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-1.5 text-left cursor-pointer min-h-[26px]"
      >
        {trace.status === 'running' ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-[#3465ef] dark:text-[#729aff]" />
        ) : trace.status === 'ok' ? (
          <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
        ) : trace.status === 'pending_approval' ? (
          <ShieldAlert className="size-3.5 shrink-0 text-amber-500" />
        ) : (
          <XCircle className="size-3.5 shrink-0 text-red-500" />
        )}
        <span className="font-mono text-[11px] font-medium text-foreground truncate">
          {trace.name}
        </span>
        {isExternal && (
          <span className="shrink-0 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
            MCP: {trace.source}
          </span>
        )}
        {dur && trace.status !== 'running' && (
          <span className="shrink-0 font-mono text-[10px] text-muted-foreground/80 tabular-nums">
            {dur}
          </span>
        )}
        <span className="ml-auto shrink-0 text-muted-foreground">
          {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        </span>
      </button>
      {expanded && (
        <div className="mt-1.5 space-y-1.5 border-t border-border/60 pt-1.5 font-mono text-[11px] text-muted-foreground">
          <pre className="overflow-x-auto whitespace-pre-wrap break-all">
            {JSON.stringify(trace.args, null, 2)}
          </pre>
          {trace.summary && <div className="text-foreground/85 break-all">{trace.summary}</div>}
        </div>
      )}
    </div>
  );
}

function CompactMemoryCard({
  summary,
  count,
  title,
  clearLabel,
  onClear,
  disabled,
}: {
  summary: string;
  count: number;
  title: string;
  clearLabel: string;
  onClear: () => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      data-testid="agent-compact-memory-card"
      className="rounded-xl border border-indigo-500/30 bg-indigo-500/6 px-3 py-2 text-xs"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex flex-1 min-w-0 items-center gap-1.5 text-left text-indigo-800 dark:text-indigo-300 cursor-pointer"
        >
          <Layers className="size-3.5 shrink-0" />
          <span className="font-medium truncate">
            {title}
            {count > 0 ? ` · ${count}` : ''}
          </span>
          <span className="ml-auto shrink-0 opacity-75">
            {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onClear}
          title={clearLabel}
          className="shrink-0 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer"
        >
          {clearLabel}
        </button>
      </div>
      {open && (
        <div className="mt-2 border-t border-indigo-500/20 pt-2 text-[12px] max-h-60 overflow-y-auto overscroll-contain">
          <AgentMarkdown content={summary} />
        </div>
      )}
    </div>
  );
}

function SessionListView({
  sessions,
  activeSessionId,
  loading,
  disabled,
  locale,
  copy,
  onSelect,
  onNew,
  onRename,
  onDelete,
}: {
  sessions: AgentSessionSummary[];
  activeSessionId: string;
  loading: boolean;
  disabled: boolean;
  locale: AdminLocale;
  copy: (typeof COPY)['zh-CN'];
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(q));
  }, [sessions, query]);

  const commitRename = (id: string) => {
    const clean = draftTitle.trim();
    if (clean) onRename(id, clean);
    setEditingId(null);
    setDraftTitle('');
  };

  return (
    <div className="space-y-2.5" data-testid="agent-session-list">
      <button
        type="button"
        data-testid="agent-new-session-btn"
        disabled={disabled}
        onClick={onNew}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#3465ef]/35 bg-[#3465ef]/10 px-3 py-2 text-xs font-medium text-[#275adb] hover:bg-[#3465ef]/16 dark:border-[#729aff]/35 dark:bg-[#729aff]/14 dark:text-[#a8c0ff] transition disabled:opacity-50 cursor-pointer"
      >
        <MessageSquarePlus className="size-3.5" />
        <span>{copy.newChat}</span>
      </button>

      {sessions.length >= 4 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchSessions}
            className="w-full rounded-lg border border-border bg-background pl-8 pr-2.5 py-1.5 text-xs outline-none focus:border-[#3465ef]"
          />
        </div>
      )}

      {loading && sessions.length === 0 ? (
        <div className="flex items-center justify-center gap-1.5 py-6 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-3 py-5 text-center text-[11px] leading-relaxed text-muted-foreground">
          {copy.noSessions}
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map((s) => {
            const active = s.id === activeSessionId;
            const isEditing = editingId === s.id;
            return (
              <div
                key={s.id}
                className={cn(
                  'group relative rounded-xl border px-2.5 py-2 transition',
                  active
                    ? 'border-[#3465ef]/50 bg-[#3465ef]/10 dark:border-[#729aff]/45 dark:bg-[#729aff]/14'
                    : 'border-transparent hover:border-border hover:bg-card',
                )}
              >
                {isEditing ? (
                  <div className="flex items-center gap-1">
                    <input
                      autoFocus
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(s.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="min-w-0 flex-1 rounded border border-[#3465ef] bg-background px-1.5 py-0.5 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(s.id)}
                      className="grid size-6 shrink-0 place-items-center rounded text-emerald-600 hover:bg-muted cursor-pointer"
                    >
                      <Check className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelect(s.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer disabled:cursor-not-allowed"
                    >
                      <div
                        className={cn(
                          'truncate text-xs font-medium leading-snug',
                          active ? 'text-[#275adb] dark:text-[#a8c0ff]' : 'text-foreground',
                        )}
                      >
                        {s.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <span>{formatRelativeTime(s.updatedAt, locale)}</span>
                        <span>·</span>
                        <span>{s.messageCount}</span>
                        {s.hasCompactSummary && (
                          <span className="rounded bg-indigo-500/12 px-1 text-[9.5px] text-indigo-700 dark:text-indigo-300">
                            compact
                          </span>
                        )}
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(s.id);
                          setDraftTitle(s.title);
                        }}
                        className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(s.id);
                        }}
                        className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface AgentWorkspaceProps {
  mode: 'dock' | 'fullscreen';
  onClose?: () => void;
}

export function AgentWorkspace({ mode, onClose }: AgentWorkspaceProps) {
  const { locale } = useAdminLocale();
  const copy = COPY[locale] || COPY['zh-CN'];
  const navigate = useNavigate();
  const {
    meta,
    skillId,
    setSkillId,
    activeSkill,
    turns,
    clearTurns,
    input,
    setInput,
    streaming,
    compacting,
    runPhase,
    runStatusMessage,
    activeToolName,
    currentStep,
    maxSteps,
    runStartedAt,
    autoApprove,
    setAutoApprove,
    pageContext,
    sendMessage,
    retryLastTurn,
    handleApproval,
    stopStream,
    compactSummary,
    compactedUpToTurnId,
    compactedCount,
    contextUsage,
    compactMemory,
    clearCompactSummary,
    sessions,
    activeSessionId,
    sessionsLoading,
    syncStatus,
    createNewSession,
    selectSession,
    renameSession,
    deleteSession,
    openFullscreen,
    dockToSide,
  } = useAgentSession();

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const nearBottomRef = useRef(true);

  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [railTab, setRailTab] = useState<'skills' | 'history'>('skills');
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [dockHistoryOpen, setDockHistoryOpen] = useState(false);
  const [dockQuickOpen, setDockQuickOpen] = useState(false);
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);

  const isFullscreen = mode === 'fullscreen';
  const extMcpCount = meta?.externalMcpServers?.length || 0;
  const busy = streaming || compacting;
  const elapsedSec = useElapsedSeconds(busy, runStartedAt);

  const resolvePhaseText = useCallback(
    (phase: AgentRunPhase): string => {
      if (phase === 'compacting') return copy.phaseCompacting;
      if (phase === 'tool') return activeToolName ? `${copy.phaseTool} ${activeToolName}…` : `${copy.phaseTool}…`;
      if (phase === 'connecting') return runStatusMessage || copy.phaseConnecting;
      if (phase === 'thinking') return copy.phaseThinking;
      if (phase === 'synthesizing') {
        return currentStep > 1
          ? `${copy.stepBadge} ${currentStep}/${maxSteps} · ${copy.phaseSynthesizing}`
          : copy.phaseSynthesizing;
      }
      return runStatusMessage || copy.phaseThinking;
    },
    [activeToolName, copy, currentStep, maxSteps, runStatusMessage],
  );

  // Smart auto-scroll: only follow bottom when user hasn't scrolled up to read
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = dist <= 96;
    nearBottomRef.current = near;
    setShowScrollBtn(!near && el.scrollHeight > el.clientHeight + 120);
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    nearBottomRef.current = true;
    setShowScrollBtn(false);
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  useEffect(() => {
    if (!nearBottomRef.current) return;
    const id = requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(id);
  }, [turns, streaming, compacting, mode]);

  // Auto-grow textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(160, Math.max(44, el.scrollHeight))}px`;
  }, [input, mode]);

  const triggerQuickPrompt = useCallback(
    (promptText: string, insertOnly = false) => {
      if (insertOnly) {
        setInput(promptText);
        setDockQuickOpen(false);
        setMobileRailOpen(false);
        requestAnimationFrame(() => textareaRef.current?.focus());
        return;
      }
      if (busy) {
        toast.info(copy.busyHint);
        return;
      }
      setDockQuickOpen(false);
      setMobileRailOpen(false);
      nearBottomRef.current = true;
      sendMessage(promptText);
    },
    [busy, copy.busyHint, sendMessage, setInput],
  );

  const handleCopyTurn = async (turnId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTurnId(turnId);
      setTimeout(() => setCopiedTurnId((cur) => (cur === turnId ? null : cur)), 1600);
    } catch {
      toast.error('复制失败');
    }
  };

  const goSettings = () => {
    onClose?.();
    if (pageContext.route.startsWith('/editor')) window.open('/admin/site/setting?tab=ai', '_blank', 'noopener,noreferrer');
    else navigate('/site/setting?tab=ai');
  };

  const slashMenuOpen = input.startsWith('/') && !input.includes('\n') && input.length <= 16;
  const slashItems = useMemo(() => {
    const items = [
      { cmd: '/compact', desc: copy.slashCompactDesc },
      { cmd: '/new', desc: copy.slashNewDesc },
      { cmd: '/clear', desc: copy.slashClearDesc },
    ];
    const q = input.toLowerCase();
    return items.filter((it) => it.cmd.startsWith(q));
  }, [copy.slashClearDesc, copy.slashCompactDesc, copy.slashNewDesc, input]);

  useEffect(() => {
    setSlashIndex(0);
  }, [input]);

  const contextColor =
    contextUsage.percent >= 80
      ? 'bg-red-500'
      : contextUsage.percent >= 55
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  const hasCompactedBoundaryInTurns = Boolean(
    compactSummary && compactedUpToTurnId && turns.some((t) => t.id === compactedUpToTurnId),
  );

  const conversationBody = (
    <div className="relative flex-1 min-h-0 flex flex-col">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={cn(
          'flex-1 min-h-0 overflow-y-auto overscroll-contain',
          isFullscreen ? 'px-4 sm:px-8 py-6' : 'px-3.5 sm:px-4 py-4',
        )}
      >
        <div className={cn('space-y-4', isFullscreen && 'max-w-4xl mx-auto w-full')}>
          {compactSummary && !hasCompactedBoundaryInTurns && (
            <CompactMemoryCard
              summary={compactSummary}
              count={compactedCount}
              title={copy.compactCardTitle}
              clearLabel={copy.compactCardClear}
              onClear={clearCompactSummary}
              disabled={busy}
            />
          )}

          {turns.length === 0 ? (
            <div className={cn('space-y-4', isFullscreen ? 'pt-8 pb-4' : 'pt-2')}>
              <div className={cn(isFullscreen && 'text-center space-y-2')}>
                <div
                  className={cn(
                    'inline-flex items-center gap-2 font-semibold text-foreground',
                    isFullscreen ? 'text-xl justify-center' : 'text-sm',
                  )}
                >
                  <span className="grid size-8 place-items-center rounded-xl bg-[#3465ef]/12 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff]">
                    <Bot className="size-4" />
                  </span>
                  <span>{activeSkill?.name[locale] || copy.title}</span>
                </div>
                {activeSkill && (
                  <p
                    className={cn(
                      'leading-relaxed text-muted-foreground',
                      isFullscreen ? 'text-sm max-w-xl mx-auto' : 'text-xs',
                    )}
                  >
                    {activeSkill.description[locale] || activeSkill.description['zh-CN']}
                  </p>
                )}
              </div>
              <div
                className={cn(
                  isFullscreen ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2' : 'space-y-2 pt-1',
                )}
              >
                {(activeSkill?.suggestions[locale] || activeSkill?.suggestions['zh-CN'] || []).map(
                  (promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      disabled={busy}
                      onClick={() => triggerQuickPrompt(promptText)}
                      className={cn(
                        'group flex items-center justify-between gap-2 w-full rounded-xl border border-border bg-muted/30 text-left text-foreground/90 hover:border-[#3465ef]/55 hover:bg-muted/65 transition disabled:opacity-50 cursor-pointer',
                        isFullscreen ? 'px-4 py-3 text-[13px] leading-snug' : 'px-3.5 py-2.5 text-xs',
                      )}
                    >
                      <span>{promptText}</span>
                      <CornerDownLeft className="size-3.5 shrink-0 text-muted-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ),
                )}
              </div>
            </div>
          ) : (
            turns.map((turn, idx) => {
              const isLastTurn = idx === turns.length - 1;
              const isActivelyStreaming = streaming && isLastTurn && turn.role === 'assistant';
              const showCompactAfterThis = Boolean(compactSummary && compactedUpToTurnId === turn.id);

              return (
                <React.Fragment key={turn.id}>
                  <div
                    className={cn(
                      'group/turn flex flex-col gap-2',
                      turn.role === 'user' ? 'items-end' : 'items-start',
                    )}
                  >
                    {turn.role === 'user' ? (
                      <div
                        className={cn(
                          'rounded-2xl rounded-br-sm bg-[#3465ef] text-white whitespace-pre-wrap break-words leading-relaxed shadow-xs',
                          isFullscreen
                            ? 'max-w-[78%] px-4 py-2.5 text-[14px]'
                            : 'max-w-[88%] px-3.5 py-2 text-[13px]',
                        )}
                      >
                        {turn.content}
                      </div>
                    ) : (
                      <div className="w-full space-y-2 min-w-0">
                        {turn.statusNote && (
                          <div className="rounded-md bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-800 dark:text-amber-300">
                            {turn.statusNote}
                          </div>
                        )}

                        {turn.thinking && (
                          <ThinkingBlock
                            text={turn.thinking}
                            label={copy.thinkingLabel}
                            activeLabel={copy.thinkingActive}
                            isActive={isActivelyStreaming && runPhase === 'thinking'}
                          />
                        )}

                        {turn.traces && turn.traces.length > 0 && (
                          <div className="space-y-1.5">
                            {turn.traces.map((tr) => (
                              <ToolTraceRow key={tr.id} trace={tr} />
                            ))}
                          </div>
                        )}

                        {turn.content && (
                          <div
                            className={cn(
                              'rounded-2xl rounded-bl-sm border border-border bg-muted/30 overflow-hidden',
                              isFullscreen ? 'px-5 py-3.5' : 'px-3.5 py-2.5',
                            )}
                          >
                            <AgentMarkdown
                              content={turn.content}
                              spacious={isFullscreen}
                              streamingCursor={isActivelyStreaming && runPhase === 'synthesizing'}
                            />
                          </div>
                        )}

                        {turn.approval && (
                          <div
                            data-testid="agent-approval-card"
                            className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                              <ShieldAlert className="size-4 shrink-0" />
                              <span>{copy.approvalTitle}</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">{copy.approvalHint}</p>
                            <div className="space-y-1.5">
                              {turn.approval.toolCalls.map((tc) => (
                                <div
                                  key={tc.id}
                                  className="rounded-lg border border-border/70 bg-card/90 p-2.5 text-[11px]"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-semibold text-foreground">
                                      {tc.name}
                                    </span>
                                    {tc.source && tc.source !== 'vanblog' && (
                                      <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-700 dark:text-indigo-300">
                                        MCP: {tc.source}
                                      </span>
                                    )}
                                  </div>
                                  <pre className="mt-1 max-h-36 overflow-auto whitespace-pre-wrap break-all font-mono text-[10.5px] text-muted-foreground">
                                    {JSON.stringify(tc.args, null, 2)}
                                  </pre>
                                </div>
                              ))}
                            </div>
                            {turn.approval.resolved ? (
                              <div className="text-[11px] font-medium text-muted-foreground">
                                {turn.approval.resolved === 'approved'
                                  ? `✓ ${copy.approved}`
                                  : `✕ ${copy.rejected}`}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  data-testid="agent-approve-btn"
                                  disabled={streaming}
                                  onClick={() =>
                                    handleApproval(turn.id, turn.approval!.approvalId, true)
                                  }
                                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#3465ef] px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                                >
                                  <Check className="size-3.5" />
                                  <span>{copy.approve}</span>
                                </button>
                                <button
                                  type="button"
                                  data-testid="agent-reject-btn"
                                  disabled={streaming}
                                  onClick={() =>
                                    handleApproval(turn.id, turn.approval!.approvalId, false)
                                  }
                                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50 cursor-pointer"
                                >
                                  <X className="size-3.5" />
                                  <span>{copy.reject}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {turn.error && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                            <span className="break-words">{turn.error}</span>
                            {isLastTurn && !busy && (
                              <button
                                type="button"
                                onClick={retryLastTurn}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-red-500/30 bg-card/80 px-2 py-1 text-[11px] font-medium text-foreground hover:bg-card cursor-pointer"
                              >
                                <RotateCcw className="size-3" />
                                <span>{copy.retry}</span>
                              </button>
                            )}
                          </div>
                        )}

                        {/* Always-visible live running indicator while streaming (never disappears mid-turn!) */}
                        {isActivelyStreaming && !turn.approval && !turn.error && (
                          <div
                            data-testid="agent-running-indicator"
                            className="inline-flex items-center gap-2 rounded-full border border-[#3465ef]/30 bg-[#3465ef]/8 px-3 py-1 text-xs text-[#275adb] dark:border-[#729aff]/35 dark:bg-[#729aff]/14 dark:text-[#a8c0ff]"
                          >
                            <Loader2 className="size-3.5 shrink-0 animate-spin" />
                            <span className="font-medium truncate max-w-[260px]">
                              {resolvePhaseText(runPhase)}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-mono text-[10.5px] opacity-80 tabular-nums">
                              <Clock className="size-3" />
                              {formatElapsed(elapsedSec)}
                            </span>
                          </div>
                        )}

                        {/* Subtle message actions (copy / retry) when completed */}
                        {!isActivelyStreaming && turn.content && (
                          <div
                            className={cn(
                              'flex items-center gap-1 pt-0.5 transition-opacity',
                              isLastTurn
                                ? 'opacity-80 hover:opacity-100'
                                : 'opacity-0 group-hover/turn:opacity-100 focus-within:opacity-100',
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => handleCopyTurn(turn.id, turn.content)}
                              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            >
                              {copiedTurnId === turn.id ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                              <span>{copiedTurnId === turn.id ? copy.copied : copy.copyReply}</span>
                            </button>
                            {isLastTurn && !busy && (
                              <button
                                type="button"
                                onClick={retryLastTurn}
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                              >
                                <RotateCcw className="size-3" />
                                <span>{copy.retry}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {showCompactAfterThis && (
                    <CompactMemoryCard
                      summary={compactSummary}
                      count={compactedCount}
                      title={copy.compactCardTitle}
                      clearLabel={copy.compactCardClear}
                      onClear={clearCompactSummary}
                      disabled={busy}
                    />
                  )}
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Scroll-to-Bottom pill when user scrolls up */}
      {showScrollBtn && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1 rounded-full border border-border bg-card/95 backdrop-blur px-3 py-1 text-xs font-medium text-foreground shadow-md hover:bg-muted transition cursor-pointer"
        >
          <ArrowDown className="size-3.5" />
          <span>{copy.scrollToBottom}</span>
        </button>
      )}
    </div>
  );

  const composerBar = (
    <div
      className={cn(
        'shrink-0 border-t border-border bg-card',
        isFullscreen
          ? 'px-4 sm:px-8 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]'
          : 'px-3.5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
      )}
    >
      <div className={cn('relative space-y-2', isFullscreen && 'max-w-4xl mx-auto w-full')}>
        {/* Live status strip while running or compacting */}
        {busy && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#3465ef]/25 bg-[#3465ef]/6 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex size-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3465ef] opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-[#3465ef]" />
              </span>
              <span className="truncate font-medium text-[#275adb] dark:text-[#a8c0ff]">
                {compacting ? copy.compactingLabel : resolvePhaseText(runPhase)}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {formatElapsed(elapsedSec)}
              </span>
            </div>
            {streaming && (
              <button
                type="button"
                onClick={stopStream}
                className="shrink-0 rounded-md bg-red-500/12 px-2 py-0.5 text-[11px] font-medium text-red-600 hover:bg-red-500/20 dark:text-red-300 cursor-pointer"
              >
                {copy.stop}
              </button>
            )}
          </div>
        )}

        {/* Slash command picker */}
        {slashMenuOpen && slashItems.length > 0 && !busy && (
          <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-border bg-card p-1.5 shadow-lg z-20">
            {slashItems.map((item, idx) => (
              <button
                key={item.cmd}
                type="button"
                onMouseEnter={() => setSlashIndex(idx)}
                onClick={() => sendMessage(item.cmd)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs cursor-pointer transition-colors',
                  idx === slashIndex ? 'bg-muted' : 'hover:bg-muted/70',
                )}
              >
                <span className="font-mono font-semibold text-[#275adb] dark:text-[#a8c0ff]">
                  {item.cmd}
                </span>
                <span className="truncate text-[11px] text-muted-foreground">{item.desc}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            rows={1}
            data-testid="agent-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                if (streaming) stopStream();
                else if (slashMenuOpen) setInput('');
                return;
              }
              if (slashMenuOpen && slashItems.length > 0 && !busy && !e.nativeEvent.isComposing) {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setSlashIndex((i) => (i + 1) % slashItems.length);
                  return;
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSlashIndex((i) => (i - 1 + slashItems.length) % slashItems.length);
                  return;
                }
                if (e.key === 'Tab') {
                  e.preventDefault();
                  setInput(slashItems[slashIndex]?.cmd || slashItems[0].cmd);
                  return;
                }
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(slashItems[slashIndex]?.cmd || slashItems[0].cmd);
                  return;
                }
              }
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={copy.inputPlaceholder}
            className={cn(
              'min-h-[44px] max-h-40 flex-1 resize-none rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 outline-none focus:border-[#3465ef] transition-colors',
              isFullscreen ? 'text-[14px]' : 'text-[14px] sm:text-[13px]',
            )}
          />
          {streaming ? (
            <button
              type="button"
              onClick={stopStream}
              title={copy.stop}
              className="grid size-11 sm:size-10 shrink-0 place-items-center rounded-xl bg-red-500 text-white hover:opacity-90 cursor-pointer"
            >
              <Square className="size-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="agent-send-btn"
              onClick={() => sendMessage()}
              disabled={!input.trim() || compacting}
              title={copy.send}
              className="grid size-11 sm:size-10 shrink-0 place-items-center rounded-xl bg-[#3465ef] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <Send className="size-4" />
            </button>
          )}
        </div>

        {/* Context meter + Compact button + sync status */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10.5px] text-muted-foreground">
          <div className="flex items-center gap-2 min-w-0">
            <div
              title={`~${contextUsage.estimatedTokens.toLocaleString()} / ${contextUsage.budgetTokens.toLocaleString()} tokens`}
              className="inline-flex items-center gap-1.5"
            >
              <span>{copy.contextLabel}</span>
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn('h-full rounded-full transition-all duration-300', contextColor)}
                  style={{ width: `${Math.max(4, contextUsage.percent)}%` }}
                />
              </div>
              <span className="font-mono tabular-nums">{contextUsage.percent}%</span>
            </div>

            {turns.length >= 4 && !meta?.isDemo && (
              <button
                type="button"
                data-testid="agent-compact-btn"
                disabled={busy}
                onClick={compactMemory}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10.5px] font-medium text-foreground/80 hover:border-[#3465ef]/50 hover:text-[#275adb] dark:hover:text-[#a8c0ff] disabled:opacity-40 cursor-pointer"
              >
                {compacting ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Minimize2 className="size-3" />
                )}
                <span>{copy.compactBtn}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {syncStatus === 'saving' && (
              <span className="inline-flex items-center gap-1 text-[10px]">
                <Loader2 className="size-2.5 animate-spin" />
                {copy.savingLabel}
              </span>
            )}
            {syncStatus === 'saved' && turns.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                <Check className="size-2.5" />
                {copy.savedLabel}
              </span>
            )}
            <span className="hidden md:inline text-[10px] opacity-80">
              {isFullscreen ? copy.hintFullscreen : copy.hintDock}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const skillsRailContent = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-[10.5px] text-muted-foreground px-1">
          {copy.quickPromptsTitle}
        </div>
        {(meta?.skills || []).map((s) => {
          const active = skillId === s.id;
          const suggestions = s.suggestions[locale] || s.suggestions['zh-CN'] || [];
          return (
            <div
              key={s.id}
              className={cn(
                'rounded-xl border transition-colors overflow-hidden',
                active
                  ? 'border-[#3465ef]/50 bg-[#3465ef]/8 dark:border-[#729aff]/45 dark:bg-[#729aff]/12'
                  : 'border-transparent bg-card/70 hover:border-border hover:bg-card',
              )}
            >
              <button
                type="button"
                onClick={() => setSkillId(s.id)}
                className="w-full p-2.5 text-left cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={cn(
                      'text-xs font-semibold',
                      active ? 'text-[#275adb] dark:text-[#a8c0ff]' : 'text-foreground',
                    )}
                  >
                    {s.name[locale] || s.name['zh-CN']}
                  </span>
                  {suggestions.length > 0 && (
                    active ? (
                      <ChevronDown className="size-3.5 text-[#275adb] dark:text-[#a8c0ff] shrink-0" />
                    ) : (
                      <ChevronRight className="size-3.5 text-muted-foreground/70 shrink-0" />
                    )
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2 leading-snug">
                  {s.description[locale] || s.description['zh-CN']}
                </div>
              </button>

              {/* Interactive quick-action prompts ALWAYS clickable inside the active skill card */}
              {active && suggestions.length > 0 && (
                <div className="border-t border-[#3465ef]/15 bg-card/70 px-2 py-2 space-y-1">
                  {suggestions.map((promptText) => (
                    <div
                      key={promptText}
                      className="group/qp flex items-start gap-1 rounded-lg hover:bg-muted/80 transition-colors"
                    >
                      <button
                        type="button"
                        data-testid="agent-skill-quick-prompt"
                        disabled={busy}
                        onClick={() => triggerQuickPrompt(promptText, false)}
                        className="flex-1 min-w-0 px-2 py-1.5 text-left text-[11px] leading-snug text-foreground/90 hover:text-[#275adb] dark:hover:text-[#a8c0ff] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {promptText}
                      </button>
                      <button
                        type="button"
                        title={copy.fillPrompt}
                        onClick={() => triggerQuickPrompt(promptText, true)}
                        className="mt-1 mr-1 grid size-6 shrink-0 place-items-center rounded text-muted-foreground opacity-60 group-hover/qp:opacity-100 hover:bg-card hover:text-foreground cursor-pointer"
                      >
                        <PenLine className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-border pt-3.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
          {copy.capabilitiesTitle}
        </div>
        <div className="rounded-xl border border-border bg-card p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Wrench className="size-3.5" />
              <span>VanBlog MCP</span>
            </span>
            <span className="font-mono font-semibold text-foreground">
              {meta?.tools?.length ?? 50} {copy.toolsBadge}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Plug className="size-3.5" />
              <span>{copy.externalMcp}</span>
            </span>
            <span className="font-mono font-semibold text-foreground">
              {extMcpCount > 0 ? `+${extMcpCount}` : '0'}
            </span>
          </div>
          {(meta?.externalMcpServers || []).length > 0 && (
            <div className="pt-1.5 border-t border-border/60 flex flex-wrap gap-1">
              {meta!.externalMcpServers!.map((srv) => (
                <span
                  key={srv.id}
                  className="rounded bg-indigo-500/12 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 dark:text-indigo-300"
                >
                  {srv.name || srv.id}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {!meta?.isDemo && (
        <div className="space-y-2 border-t border-border pt-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
            {copy.safetyTitle}
          </div>
          <button
            type="button"
            data-testid="agent-auto-approve-toggle"
            onClick={() => setAutoApprove((v) => !v)}
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-xs font-medium transition cursor-pointer',
              autoApprove
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-border bg-card text-foreground/85 hover:bg-muted',
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              {autoApprove ? <Zap className="size-3.5" /> : <ShieldCheck className="size-3.5 text-emerald-500" />}
              <span>{autoApprove ? copy.autoApproveOn : copy.autoApproveOff}</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );

  const railBody = (
    <div className="flex h-full flex-col min-h-0">
      {/* Rail tab switcher: Quick Skills vs Saved Conversations */}
      <div className="shrink-0 p-3 pb-2">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
          <button
            type="button"
            onClick={() => setRailTab('skills')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition cursor-pointer',
              railTab === 'skills'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Sparkles className="size-3.5" />
            <span>{copy.skillsTitle}</span>
          </button>
          <button
            type="button"
            onClick={() => setRailTab('history')}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition cursor-pointer',
              railTab === 'history'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <History className="size-3.5" />
            <span>{copy.historyTitle}</span>
            {sessions.length > 0 && (
              <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums">
                {sessions.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pb-4">
        {railTab === 'skills' ? (
          skillsRailContent
        ) : (
          <SessionListView
            sessions={sessions}
            activeSessionId={activeSessionId}
            loading={sessionsLoading}
            disabled={busy}
            locale={locale}
            copy={copy}
            onSelect={(id) => {
              selectSession(id);
              setMobileRailOpen(false);
            }}
            onNew={() => {
              createNewSession();
              setMobileRailOpen(false);
            }}
            onRename={renameSession}
            onDelete={deleteSession}
          />
        )}
      </div>
    </div>
  );

  const local = (!meta?.ready || meta.isDemo) && !streaming;
  const subtitle = local
    ? translator(locale)('写作工具 · 无需 API Key', '寫作工具 · 無需 API Key', 'Writing tools · No API key needed')
    : copy.subtitle;
  const start = <LocalStart onClose={onClose} demo={!!meta?.isDemo} />;

  // Fullscreen Studio mode
  if (isFullscreen) {
    return (
      <div
        data-testid="agent-fullscreen-workspace"
        className="flex h-full min-h-0 flex-col bg-background"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {!local && (
              <button
                type="button"
                onClick={() => setMobileRailOpen((v) => !v)}
                aria-label="Toggle Agent Panel"
                className="lg:hidden grid size-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <PanelLeft className="size-4" />
              </button>
            )}
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#3465ef]/12 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff]">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate">
                  {copy.title}
                </h1>
                {meta?.ready && !meta.isDemo && (
                  <span className="hidden sm:inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {meta.model}
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!local && (
              <button
                type="button"
                disabled={busy}
                onClick={createNewSession}
                title={copy.newChat}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground/85 hover:bg-muted disabled:opacity-40 transition cursor-pointer"
              >
                <MessageSquarePlus className="size-3.5" />
                <span className="hidden sm:inline">{copy.newChat}</span>
              </button>
            )}
            <button
              type="button"
              data-testid="agent-dock-to-side-btn"
              onClick={dockToSide}
              className="hidden lg:inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground/85 hover:bg-muted transition cursor-pointer"
            >
              <PanelRight className="size-3.5" />
              <span>{copy.dockToSide}</span>
            </button>
            <button
              type="button"
              onClick={goSettings}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
            >
              <Settings className="size-3.5" />
              <span className="hidden sm:inline">{copy.goConfigure}</span>
            </button>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={clearTurns}
                disabled={busy}
                title={copy.clearChat}
                className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        </header>

        {local ? (
          start
        ) : (
          <div className="relative flex flex-1 min-h-0 overflow-hidden">
            {/* Desktop Left Rail (visible from lg+ so laptops get full quick-actions & history!) */}
            <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-border bg-muted/15 min-h-0">
              {railBody}
            </aside>

            {/* Mobile/Tablet overlay drawer for Left Rail */}
            {mobileRailOpen && (
              <div className="lg:hidden absolute inset-0 z-30 flex">
                <div className="w-72 max-w-[85vw] h-full border-r border-border bg-card shadow-xl flex flex-col">
                  <div className="flex items-center justify-between border-b border-border px-3 py-2">
                    <span className="text-xs font-semibold">{copy.title}</span>
                    <button
                      type="button"
                      onClick={() => setMobileRailOpen(false)}
                      className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <div className="flex-1 min-h-0">{railBody}</div>
                </div>
                <button
                  type="button"
                  aria-label="Close overlay"
                  onClick={() => setMobileRailOpen(false)}
                  className="flex-1 bg-slate-950/30 backdrop-blur-[1px]"
                />
              </div>
            )}

            {/* Main conversation column */}
            <div className="flex flex-1 min-w-0 flex-col bg-background">
              {conversationBody}
              {composerBar}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Dock mode (side-by-side non-blocking desktop pane OR mobile bottom sheet body)
  const dockSuggestions = activeSkill?.suggestions[locale] || activeSkill?.suggestions['zh-CN'] || [];

  return (
    <div data-testid="agent-dock-panel" className="flex h-full min-h-0 flex-col bg-card">
      <div className="flex shrink-0 items-center justify-between border-b border-border px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#3465ef]/12 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff]">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="shrink-0">{copy.title}</span>
              {meta?.ready && !meta.isDemo && (
                <span className="hidden sm:inline-block truncate rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground max-w-[130px]">
                  {meta.model}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {!local && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setDockHistoryOpen(false);
                  createNewSession();
                }}
                title={copy.newChat}
                className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer"
              >
                <MessageSquarePlus className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDockQuickOpen(false);
                  setDockHistoryOpen((v) => !v);
                }}
                title={copy.historyTitle}
                className={cn(
                  'grid size-8 place-items-center rounded-md transition cursor-pointer',
                  dockHistoryOpen
                    ? 'bg-[#3465ef]/12 text-[#275adb] dark:text-[#a8c0ff]'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <History className="size-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            data-testid="agent-open-fullscreen-btn"
            onClick={openFullscreen}
            title={copy.openFullscreen}
            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <Maximize2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={goSettings}
            title={copy.goConfigure}
            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <Settings className="size-3.5" />
          </button>
          {turns.length > 0 && (
            <button
              type="button"
              onClick={clearTurns}
              disabled={busy}
              title={copy.clearChat}
              className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Agent"
              className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {local ? (
        start
      ) : dockHistoryOpen ? (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold">{copy.historyTitle}</span>
            <button
              type="button"
              onClick={() => setDockHistoryOpen(false)}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <SessionListView
            sessions={sessions}
            activeSessionId={activeSessionId}
            loading={sessionsLoading}
            disabled={busy}
            locale={locale}
            copy={copy}
            onSelect={(id) => {
              selectSession(id);
              setDockHistoryOpen(false);
            }}
            onNew={() => {
              createNewSession();
              setDockHistoryOpen(false);
            }}
            onRename={renameSession}
            onDelete={deleteSession}
          />
        </div>
      ) : (
        <>
          {/* Skill selector & Capabilities strip */}
          <div className="shrink-0 space-y-2 border-b border-border bg-muted/25 px-3.5 py-2">
            {meta?.skills && meta.skills.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
                {meta.skills.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSkillId(s.id);
                      if (turns.length > 0) setDockQuickOpen(true);
                    }}
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
                      skillId === s.id
                        ? 'bg-[#3465ef] text-white dark:bg-[#729aff] dark:text-slate-950'
                        : 'border border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s.name[locale] || s.name['zh-CN']}
                  </button>
                ))}
              </div>
            )}

            {/* Quick prompts dropdown in dock mode even mid-conversation */}
            {dockQuickOpen && turns.length > 0 && dockSuggestions.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-2 space-y-1">
                <div className="flex items-center justify-between px-1 text-[10.5px] text-muted-foreground">
                  <span>{activeSkill?.name[locale] || copy.skillsTitle}</span>
                  <button
                    type="button"
                    onClick={() => setDockQuickOpen(false)}
                    className="hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </div>
                {dockSuggestions.map((promptText) => (
                  <button
                    key={promptText}
                    type="button"
                    disabled={busy}
                    onClick={() => triggerQuickPrompt(promptText)}
                    className="block w-full rounded-md px-2 py-1.5 text-left text-[11px] text-foreground/90 hover:bg-muted disabled:opacity-50 cursor-pointer"
                  >
                    {promptText}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <Wrench className="size-3" />
                  <span>
                    {meta?.tools?.length ?? 50} {copy.toolsBadge}
                  </span>
                </span>
                {extMcpCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                    <Plug className="size-2.5" />
                    +{extMcpCount} {copy.externalMcp}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {turns.length > 0 && dockSuggestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDockQuickOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <MessageSquare className="size-2.5" />
                    <span>{copy.skillsTitle}</span>
                  </button>
                )}
                {!meta?.isDemo && (
                  <button
                    type="button"
                    data-testid="agent-auto-approve-toggle"
                    onClick={() => setAutoApprove((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border transition cursor-pointer',
                      autoApprove
                        ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {autoApprove ? <Zap className="size-2.5" /> : <ShieldCheck className="size-2.5" />}
                    <span>{autoApprove ? copy.autoApproveOn : copy.autoApproveOff}</span>
                  </button>
                )}
                {(pageContext.draftId || pageContext.articleId) && (
                  <span className="rounded bg-[#3465ef]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#275adb] dark:text-[#a8c0ff]">
                    {pageContext.draftId
                      ? `${copy.contextDraft} #${pageContext.draftId}`
                      : `${copy.contextArticle} #${pageContext.articleId}`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {conversationBody}
          {composerBar}
        </>
      )}
    </div>
  );
}

/**
 * Non-blocking resizable right split-pane dock for Desktop viewports (`lg+`).
 * Sits cleanly beside `<main>` with NO modal backdrop so the user can interact with
 * Articles, Editor, Media, or Settings simultaneously while resizing the divider.
 */
export function AgentSplitDock() {
  const { locale } = useAdminLocale();
  const copy = COPY[locale] || COPY['zh-CN'];
  const { dockWidth, setDockWidth, setDockOpen } = useAgentSession();
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = dockWidth;
    setDragging(true);

    const onPointerMove = (ev: PointerEvent) => {
      const delta = startX - ev.clientX;
      setDockWidth(startWidth + delta);
    };
    const onPointerUp = () => {
      setDragging(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <div
      data-testid="agent-split-dock"
      className="hidden lg:flex sticky top-0 h-dvh shrink-0 select-none"
      style={{ width: dockWidth }}
    >
      {/* Drag Resize Handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={copy.resizeHint}
        tabIndex={0}
        data-testid="agent-split-resizer"
        title={copy.resizeHint}
        onPointerDown={onPointerDown}
        onDoubleClick={() => setDockWidth(DEFAULT_DOCK_WIDTH)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setDockWidth(dockWidth + 24);
          else if (e.key === 'ArrowRight') setDockWidth(dockWidth - 24);
        }}
        className={cn(
          'group relative flex w-2 shrink-0 cursor-col-resize items-center justify-center border-l border-border bg-background/60 transition-colors hover:bg-[#3465ef]/15 focus-visible:outline-none focus-visible:bg-[#3465ef]/20',
          dragging && 'bg-[#3465ef]/25',
        )}
      >
        <div
          className={cn(
            'h-10 w-0.5 rounded-full bg-border transition-colors group-hover:bg-[#3465ef]',
            dragging && 'bg-[#3465ef]',
          )}
        />
        <GripVertical className="pointer-events-none absolute size-3 text-muted-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      {/* Actual Agent Panel */}
      <div className="flex-1 min-w-0 h-full select-text">
        <AgentWorkspace mode="dock" onClose={() => setDockOpen(false)} />
      </div>
    </div>
  );
}
