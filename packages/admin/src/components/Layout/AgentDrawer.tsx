import * as Dialog from '@radix-ui/react-dialog';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  Bot,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  Plug,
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
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiFetch, getToken } from '@/lib/api';
import { AdminLocale, useAdminLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type SkillId = string;

interface AgentSkillMeta {
  id: SkillId;
  name: Record<AdminLocale, string>;
  description: Record<AdminLocale, string>;
  suggestions: Record<AdminLocale, string[]>;
  custom?: boolean;
}

interface AgentMeta {
  ready: boolean;
  isDemo: boolean;
  enabled: boolean;
  model: string;
  skills: AgentSkillMeta[];
  tools: Array<{ name: string; description: string; readOnly: boolean }>;
  externalMcpServers?: Array<{ id: string; name: string; url: string; readOnly?: boolean }>;
}

interface ToolTrace {
  id: string;
  name: string;
  source?: string;
  args: Record<string, any>;
  readOnly: boolean;
  status: 'running' | 'ok' | 'error' | 'pending_approval' | 'rejected';
  summary?: string;
}

interface ApprovalPrompt {
  approvalId: string;
  toolCalls: Array<{
    id: string;
    name: string;
    source?: string;
    args: Record<string, any>;
    description: string;
  }>;
  resolved?: 'approved' | 'rejected';
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
  traces?: ToolTrace[];
  approval?: ApprovalPrompt;
  statusNote?: string;
  error?: string;
}

const SESSION_STORAGE_KEY = 'vanblog_studio_agent_session_v1';

const COPY: Record<
  AdminLocale,
  {
    title: string;
    subtitle: string;
    demoBanner: string;
    notConfigured: string;
    goConfigure: string;
    clearChat: string;
    inputPlaceholder: string;
    send: string;
    stop: string;
    readOnlyAuto: string;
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
    wideMode: string;
    normalMode: string;
    mutatedToast: string;
    hintFooter: string;
  }
> = {
  'zh-CN': {
    title: 'VanBlog Agent',
    subtitle: '写作润色 · 数据分析 · 站点配置 · 外接 MCP',
    demoBanner: '演示站模式：已禁用写入与外部模型调用，自部署配置 API Key 后即可完整使用。',
    notConfigured: '尚未配置 AI 模型，配好 DeepSeek / OpenAI / Anthropic API Key 即可开箱对话。',
    goConfigure: '去配置模型',
    clearChat: '清空对话',
    inputPlaceholder: '输入指令：分析流量、改配置、写稿或调 MCP…',
    send: '发送',
    stop: '停止',
    readOnlyAuto: '只读自动',
    autoApproveOn: '写入自动执行',
    autoApproveOff: '写入需确认',
    approvalTitle: '需要你确认写操作',
    approvalHint: '以下操作会修改站点数据或调用外部写工具，请核对参数后放行：',
    approve: '批准执行',
    reject: '拒绝',
    approved: '已批准执行',
    rejected: '已拒绝',
    contextDraft: '当前草稿',
    contextArticle: '当前文章',
    toolsBadge: '内置工具',
    externalMcp: '外部 MCP',
    thinkingLabel: '思考过程',
    wideMode: '宽屏模式',
    normalMode: '默认宽度',
    mutatedToast: 'Agent 已完成站点变更',
    hintFooter: 'Enter 发送 · Shift+Enter 换行 · ⌘J 开关面板',
  },
  en: {
    title: 'VanBlog Agent',
    subtitle: 'Writing · Analytics · Site Config · Custom MCP',
    demoBanner: 'Demo mode: live LLM calls and writes are disabled. Self-host and add an API key to unlock.',
    notConfigured: 'No AI model configured yet. Add a DeepSeek, OpenAI, or Anthropic key to start.',
    goConfigure: 'Configure AI',
    clearChat: 'Clear',
    inputPlaceholder: 'Analyze traffic, update site/theme/plugins, draft a post, or run MCP tools…',
    send: 'Send',
    stop: 'Stop',
    readOnlyAuto: 'Read auto',
    autoApproveOn: 'Auto-run writes',
    autoApproveOff: 'Approve writes',
    approvalTitle: 'Approval required',
    approvalHint: 'Review the write tool call(s) before applying changes:',
    approve: 'Approve & run',
    reject: 'Reject',
    approved: 'Approved',
    rejected: 'Rejected',
    contextDraft: 'Draft',
    contextArticle: 'Post',
    toolsBadge: 'tools',
    externalMcp: 'ext MCP',
    thinkingLabel: 'Reasoning',
    wideMode: 'Wide view',
    normalMode: 'Compact view',
    mutatedToast: 'Agent applied site changes',
    hintFooter: 'Enter to send · Shift+Enter newline · ⌘J toggle',
  },
  'zh-TW': {
    title: 'VanBlog Agent',
    subtitle: '寫作潤飾 · 資料分析 · 站點設定 · 外接 MCP',
    demoBanner: '展示站模式：已停用寫入與外部模型呼叫，自架設定 API Key 後即可完整使用。',
    notConfigured: '尚未設定 AI 模型，填寫 DeepSeek / OpenAI / Anthropic API Key 即可開始對話。',
    goConfigure: '前往設定',
    clearChat: '清空對話',
    inputPlaceholder: '輸入指令：分析流量、改設定、寫稿或調 MCP…',
    send: '發送',
    stop: '停止',
    readOnlyAuto: '唯讀自動',
    autoApproveOn: '寫入自動執行',
    autoApproveOff: '寫入需確認',
    approvalTitle: '需要你確認寫入操作',
    approvalHint: '以下操作會修改站點資料，請核對參數後放行：',
    approve: '批准執行',
    reject: '拒絕',
    approved: '已批准執行',
    rejected: '已拒絕',
    contextDraft: '目前草稿',
    contextArticle: '目前文章',
    toolsBadge: '內建工具',
    externalMcp: '外部 MCP',
    thinkingLabel: '思考過程',
    wideMode: '寬螢幕模式',
    normalMode: '預設寬度',
    mutatedToast: 'Agent 已完成站點變更',
    hintFooter: 'Enter 發送 · Shift+Enter 換行 · ⌘J 開關面板',
  },
};

function renderSafeMarkdown(md: string): string {
  const rawHtml = marked.parse(md || '', { async: false, gfm: true, breaks: true }) as string;
  return DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['target', 'rel'],
  });
}

function AgentMarkdown({ content }: { content: string }) {
  const html = useMemo(() => renderSafeMarkdown(content), [content]);
  return (
    <div
      className="agent-md text-[13px] leading-relaxed text-foreground break-words [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_h1]:text-base [&_h1]:font-semibold [&_h1]:mt-3 [&_h1]:mb-1.5 [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:mt-2.5 [&_h2]:mb-1 [&_h3]:text-[13px] [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-4 [&_ol]:my-1.5 [&_li]:my-0.5 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11.5px] [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border/70 [&_pre]:bg-card [&_pre]:p-2.5 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_table]:block [&_table]:overflow-x-auto [&_th]:border [&_th]:border-border [&_th]:bg-muted/70 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_blockquote]:border-l-2 [&_blockquote]:border-[#3465ef]/50 [&_blockquote]:pl-2.5 [&_blockquote]:text-muted-foreground [&_a]:text-[#275adb] [&_a]:underline dark:[&_a]:text-[#8eb0ff]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function ThinkingBlock({ text, label }: { text: string; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-border/70 bg-muted/25 px-2.5 py-1.5 text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1.5 text-left text-muted-foreground hover:text-foreground cursor-pointer"
      >
        <Brain className="size-3.5 shrink-0 text-indigo-500" />
        <span className="font-medium text-[11px]">{label}</span>
        <span className="ml-auto">
          {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        </span>
      </button>
      {open && (
        <div className="mt-1.5 border-t border-border/60 pt-1.5 text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
          {text}
        </div>
      )}
    </div>
  );
}

function ToolTraceRow({ trace }: { trace: ToolTrace }) {
  const [expanded, setExpanded] = useState(false);
  const isExternal = trace.source && trace.source !== 'vanblog';
  return (
    <div className="rounded-lg border border-border/80 bg-muted/40 px-2.5 py-1.5 text-xs">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-1.5 text-left cursor-pointer min-h-[26px]"
      >
        {trace.status === 'running' ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-blue-500" />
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
        <span className="ml-auto shrink-0 text-muted-foreground">
          {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        </span>
      </button>
      {expanded && (
        <div className="mt-1.5 space-y-1 border-t border-border/60 pt-1.5 font-mono text-[11px] text-muted-foreground">
          <pre className="overflow-x-auto whitespace-pre-wrap break-all">
            {JSON.stringify(trace.args, null, 2)}
          </pre>
          {trace.summary && <div className="text-foreground/80 break-all">{trace.summary}</div>}
        </div>
      )}
    </div>
  );
}

function loadSavedSession(): { skillId: SkillId; turns: ChatTurn[] } {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { skillId: 'general', turns: [] };
    const parsed = JSON.parse(raw);
    return {
      skillId: typeof parsed?.skillId === 'string' ? parsed.skillId : 'general',
      turns: Array.isArray(parsed?.turns) ? parsed.turns.slice(-30) : [],
    };
  } catch {
    return { skillId: 'general', turns: [] };
  }
}

export interface AgentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AgentDrawer({ open, onOpenChange }: AgentDrawerProps) {
  const { locale } = useAdminLocale();
  const copy = COPY[locale] || COPY['zh-CN'];
  const location = useLocation();
  const navigate = useNavigate();

  const initialSession = useMemo(() => loadSavedSession(), []);
  const [meta, setMeta] = useState<AgentMeta | null>(null);
  const [skillId, setSkillId] = useState<SkillId>(initialSession.skillId);
  const [turns, setTurns] = useState<ChatTurn[]>(initialSession.turns);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [wide, setWide] = useState(false);
  const [autoApprove, setAutoApprove] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Persist session in localStorage
  useEffect(() => {
    try {
      const compact = turns.slice(-30).map((t) => ({
        ...t,
        // Drop unresolved pending approvals on reload since server memory expires
        approval: t.approval?.resolved ? t.approval : undefined,
      }));
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ skillId, turns: compact }));
    } catch {
      // ignore storage quota errors
    }
  }, [skillId, turns]);

  // Global ⌘J / Ctrl+J toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  // Load agent readiness, skills & external MCP servers whenever drawer opens
  useEffect(() => {
    if (!open) return;
    apiFetch<AgentMeta>('/api/admin/ai/agent/meta')
      .then((res) => {
        if (res.statusCode === 200 && res.data) {
          setMeta(res.data);
        }
      })
      .catch(() => {});
  }, [open]);

  // Auto-scroll to bottom on open and new streamed output
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(id);
  }, [open, turns, streaming]);

  // Detect current editor / page context
  const pageContext = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const idNum = Number(params.get('id'));
    const type = params.get('type');
    const ctx: { route: string; articleId?: number; draftId?: number } = {
      route: location.pathname + location.search,
    };
    if (location.pathname.startsWith('/editor') && !Number.isNaN(idNum) && idNum > 0) {
      if (type === 'draft') ctx.draftId = idNum;
      else ctx.articleId = idNum;
    }
    return ctx;
  }, [location.pathname, location.search]);

  const activeSkill = useMemo(() => {
    return meta?.skills?.find((s) => s.id === skillId) || meta?.skills?.[0] || null;
  }, [meta, skillId]);

  const consumeSseStream = async (
    url: string,
    payload: Record<string, any>,
    assistantTurnId: string,
  ) => {
    const ac = new AbortController();
    abortRef.current = ac;
    setStreaming(true);

    try {
      const token = getToken();
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { token } : {}),
        },
        body: JSON.stringify(payload),
        signal: ac.signal,
      });

      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => '');
        throw new Error(text || `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          let ev: any;
          try {
            ev = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }

          if (ev.type === 'done' && Array.isArray(ev.mutatedTools) && ev.mutatedTools.length > 0) {
            window.dispatchEvent(
              new CustomEvent('vanblog:agent-mutated', { detail: { tools: ev.mutatedTools } }),
            );
            toast.success(`${copy.mutatedToast} (${ev.mutatedTools.join(', ')})`);
          }

          setTurns((prev) =>
            prev.map((turn) => {
              if (turn.id !== assistantTurnId) return turn;
              const traces = [...(turn.traces || [])];
              if (ev.type === 'thinking_delta') {
                return { ...turn, thinking: (turn.thinking || '') + String(ev.delta || '') };
              }
              if (ev.type === 'text_delta') {
                return { ...turn, content: turn.content + String(ev.delta || '') };
              }
              if (ev.type === 'status') {
                return { ...turn, statusNote: String(ev.message || '') };
              }
              if (ev.type === 'tool_call') {
                traces.push({
                  id: ev.id,
                  name: ev.name,
                  source: ev.source,
                  args: ev.args || {},
                  readOnly: Boolean(ev.readOnly),
                  status: ev.readOnly || autoApprove ? 'running' : 'pending_approval',
                });
                const paddedContent =
                  turn.content && !turn.content.endsWith('\n\n')
                    ? `${turn.content.replace(/\n+$/, '')}\n\n`
                    : turn.content;
                return { ...turn, content: paddedContent, traces };
              }
              if (ev.type === 'tool_result') {
                const idx = traces.findIndex((t) => t.id === ev.id);
                const nextStatus = ev.ok ? 'ok' : 'error';
                if (idx >= 0) {
                  traces[idx] = { ...traces[idx], status: nextStatus, summary: ev.summary };
                } else {
                  traces.push({
                    id: ev.id,
                    name: ev.name,
                    source: ev.source,
                    args: {},
                    readOnly: false,
                    status: nextStatus,
                    summary: ev.summary,
                  });
                }
                return { ...turn, traces };
              }
              if (ev.type === 'approval_required') {
                return {
                  ...turn,
                  approval: {
                    approvalId: ev.approvalId,
                    toolCalls: ev.toolCalls || [],
                  },
                };
              }
              if (ev.type === 'error') {
                return { ...turn, error: String(ev.message || 'Agent error') };
              }
              return turn;
            }),
          );
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setTurns((prev) =>
          prev.map((turn) =>
            turn.id === assistantTurnId
              ? { ...turn, error: err?.message || 'Request failed' }
              : turn,
          ),
        );
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || streaming) return;
    setInput('');

    const userTurn: ChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      content,
    };
    const assistantTurn: ChatTurn = {
      id: `a_${Date.now() + 1}`,
      role: 'assistant',
      content: '',
      traces: [],
    };

    const historyMessages = [
      ...turns
        .filter((t) => t.content.trim())
        .map((t) => ({ role: t.role, content: t.content })),
      { role: 'user' as const, content },
    ];

    setTurns((prev) => [...prev, userTurn, assistantTurn]);
    await consumeSseStream(
      '/api/admin/ai/agent/chat',
      { messages: historyMessages, skillId, pageContext, autoApprove },
      assistantTurn.id,
    );
  };

  const handleApproval = async (turnId: string, approvalId: string, approved: boolean) => {
    if (streaming) return;
    setTurns((prev) =>
      prev.map((t) =>
        t.id === turnId && t.approval
          ? {
              ...t,
              approval: { ...t.approval, resolved: approved ? 'approved' : 'rejected' },
            }
          : t,
      ),
    );
    await consumeSseStream('/api/admin/ai/agent/approve', { approvalId, approved }, turnId);
  };

  const stopStream = () => {
    abortRef.current?.abort();
  };

  const extMcpCount = meta?.externalMcpServers?.length || 0;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] dark:bg-black/55" />
        <Dialog.Content
          id="vanblog-agent-drawer"
          aria-describedby={undefined}
          className={cn(
            'fixed z-50 flex flex-col bg-card shadow-2xl outline-none transition-[width] duration-200',
            // Mobile: native bottom sheet
            'inset-x-0 bottom-0 h-[92dvh] rounded-t-2xl border-t border-border',
            // Tablet & Desktop: right-hand docked drawer
            'sm:inset-x-auto sm:top-0 sm:right-0 sm:bottom-0 sm:h-dvh sm:rounded-none sm:border-t-0 sm:border-l',
            wide ? 'sm:w-[44rem] sm:max-w-[92vw]' : 'sm:w-[30rem] sm:max-w-[92vw]',
          )}
        >
          {/* Mobile sheet grabber */}
          <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
            <div className="h-1 w-10 rounded-full bg-border" />
          </div>

          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border px-3.5 sm:px-4 py-2.5 sm:py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#3465ef]/12 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff]">
                <Sparkles className="size-4" />
              </div>
              <div className="min-w-0">
                <Dialog.Title className="flex items-center gap-2 text-sm font-semibold">
                  <span className="shrink-0">{copy.title}</span>
                  {meta?.model && !meta.isDemo && (
                    <span className="hidden sm:inline-block truncate rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground max-w-[140px]">
                      {meta.model}
                    </span>
                  )}
                </Dialog.Title>
                <p className="truncate text-[11px] text-muted-foreground">{copy.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setWide((v) => !v)}
                title={wide ? copy.normalMode : copy.wideMode}
                className="hidden sm:grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                {wide ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  navigate('/site/setting?tab=ai');
                }}
                title={copy.goConfigure}
                className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <Settings className="size-3.5" />
              </button>
              {turns.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTurns([])}
                  disabled={streaming}
                  title={copy.clearChat}
                  className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close Agent"
                className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Skill selector & Capabilities strip */}
          <div className="shrink-0 space-y-2 border-b border-border bg-muted/25 px-3.5 sm:px-4 py-2">
            {meta?.skills && meta.skills.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
                {meta.skills.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSkillId(s.id)}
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
                    {autoApprove ? (
                      <Zap className="size-2.5" />
                    ) : (
                      <ShieldCheck className="size-2.5" />
                    )}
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

          {/* Demo / Unconfigured Banner */}
          {meta?.isDemo && (
            <div className="shrink-0 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
              {copy.demoBanner}
            </div>
          )}
          {meta && !meta.isDemo && !meta.ready && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">{copy.notConfigured}</span>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  navigate('/site/setting?tab=ai');
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-foreground px-2.5 py-1 text-[11px] font-medium text-background hover:opacity-90 cursor-pointer"
              >
                <Settings className="size-3" />
                <span>{copy.goConfigure}</span>
              </button>
            </div>
          )}

          {/* Conversation Body */}
          <div
            ref={scrollRef}
            className="flex-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-3.5 sm:px-4 py-4"
          >
            {turns.length === 0 ? (
              <div className="space-y-3 pt-2 sm:pt-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Bot className="size-4 text-[#3465ef] dark:text-[#729aff]" />
                  <span>{activeSkill?.name[locale] || copy.title}</span>
                </div>
                {activeSkill && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {activeSkill.description[locale] || activeSkill.description['zh-CN']}
                  </p>
                )}
                <div className="space-y-2 pt-1">
                  {(activeSkill?.suggestions[locale] || activeSkill?.suggestions['zh-CN'] || []).map(
                    (promptText) => (
                      <button
                        key={promptText}
                        type="button"
                        onClick={() => sendMessage(promptText)}
                        className="block w-full rounded-xl border border-border bg-muted/35 px-3.5 py-2.5 text-left text-xs text-foreground/90 hover:border-[#3465ef]/50 hover:bg-muted/70 transition cursor-pointer"
                      >
                        {promptText}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ) : (
              turns.map((turn) => (
                <div
                  key={turn.id}
                  className={cn(
                    'flex flex-col gap-2',
                    turn.role === 'user' ? 'items-end' : 'items-start',
                  )}
                >
                  {turn.role === 'user' ? (
                    <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-[#3465ef] px-3.5 py-2 text-[13px] leading-relaxed text-white whitespace-pre-wrap break-words">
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
                        <ThinkingBlock text={turn.thinking} label={copy.thinkingLabel} />
                      )}

                      {turn.traces && turn.traces.length > 0 && (
                        <div className="space-y-1.5">
                          {turn.traces.map((tr) => (
                            <ToolTraceRow key={tr.id} trace={tr} />
                          ))}
                        </div>
                      )}

                      {turn.content && (
                        <div className="rounded-2xl rounded-bl-sm border border-border bg-muted/35 px-3.5 py-2.5 overflow-hidden">
                          <AgentMarkdown content={turn.content} />
                        </div>
                      )}

                      {turn.approval && (
                        <div
                          data-testid="agent-approval-card"
                          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2.5"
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
                                className="rounded-lg border border-border/70 bg-card/90 p-2 text-[11px]"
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
                                <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[10px] text-muted-foreground">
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
                        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                          {turn.error}
                        </div>
                      )}

                      {streaming &&
                        turn.id === turns[turns.length - 1]?.id &&
                        !turn.content &&
                        !turn.approval &&
                        !turn.error && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>Thinking…</span>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Input Footer */}
          <div className="shrink-0 border-t border-border bg-card px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-1.5">
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                data-testid="agent-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={copy.inputPlaceholder}
                className="min-h-[44px] max-h-32 flex-1 resize-none rounded-xl border border-border bg-muted/40 px-3 py-2 text-[14px] sm:text-[13px] outline-none focus:border-[#3465ef]"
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
                  disabled={!input.trim()}
                  title={copy.send}
                  className="grid size-11 sm:size-10 shrink-0 place-items-center rounded-xl bg-[#3465ef] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="size-4" />
                </button>
              )}
            </div>
            <div className="hidden sm:block text-[10px] text-muted-foreground text-center">
              {copy.hintFooter}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
