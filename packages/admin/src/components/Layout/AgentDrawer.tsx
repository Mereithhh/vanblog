import * as Dialog from '@radix-ui/react-dialog';
import {
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiFetch, getToken } from '@/lib/api';
import { AdminLocale, useAdminLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type SkillId = 'general' | 'writer' | 'moderator' | 'seo_geo';

interface AgentSkillMeta {
  id: SkillId;
  name: Record<AdminLocale, string>;
  description: Record<AdminLocale, string>;
  suggestions: Record<AdminLocale, string[]>;
}

interface AgentMeta {
  ready: boolean;
  isDemo: boolean;
  enabled: boolean;
  model: string;
  skills: AgentSkillMeta[];
  tools: Array<{ name: string; description: string; readOnly: boolean }>;
}

interface ToolTrace {
  id: string;
  name: string;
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
    args: Record<string, any>;
    description: string;
  }>;
  resolved?: 'approved' | 'rejected';
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  traces?: ToolTrace[];
  approval?: ApprovalPrompt;
  error?: string;
}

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
    approvalTitle: string;
    approvalHint: string;
    approve: string;
    reject: string;
    approved: string;
    rejected: string;
    contextDraft: string;
    contextArticle: string;
    toolsBadge: string;
    hintFooter: string;
  }
> = {
  'zh-CN': {
    title: 'VanBlog Agent',
    subtitle: '内置写作、润色、评论审核与站点运维助手',
    demoBanner: '演示站模式：已禁用写入与外部模型调用，自部署配置 API Key 后即可完整使用。',
    notConfigured: '尚未配置 AI 模型，配好 OpenAI 兼容或 Anthropic API Key 即可开箱对话。',
    goConfigure: '去配置模型',
    clearChat: '清空对话',
    inputPlaceholder: '输入指令，如「帮我润色当前草稿」或「检查待审核评论」…',
    send: '发送',
    stop: '停止',
    readOnlyAuto: '只读自动 · 写入需确认',
    approvalTitle: '需要你确认写操作',
    approvalHint: '以下操作会修改站点数据，请核对参数后放行：',
    approve: '批准执行',
    reject: '拒绝',
    approved: '已批准执行',
    rejected: '已拒绝',
    contextDraft: '当前草稿',
    contextArticle: '当前文章',
    toolsBadge: '个业务工具',
    hintFooter: 'Enter 发送 · Shift+Enter 换行 · ⌘J 开关面板',
  },
  en: {
    title: 'VanBlog Agent',
    subtitle: 'Built-in copilot for writing, moderation & site ops',
    demoBanner: 'Demo mode: live LLM calls and writes are disabled. Self-host and add an API key to unlock.',
    notConfigured: 'No AI model configured yet. Add an OpenAI-compatible or Anthropic API key to start.',
    goConfigure: 'Configure AI',
    clearChat: 'Clear',
    inputPlaceholder: 'Ask to polish a draft, review comments, or audit SEO/GEO…',
    send: 'Send',
    stop: 'Stop',
    readOnlyAuto: 'Read auto · Writes require approval',
    approvalTitle: 'Approval required',
    approvalHint: 'Review the write tool call(s) before applying changes:',
    approve: 'Approve & run',
    reject: 'Reject',
    approved: 'Approved',
    rejected: 'Rejected',
    contextDraft: 'Draft',
    contextArticle: 'Post',
    toolsBadge: 'tools',
    hintFooter: 'Enter to send · Shift+Enter newline · ⌘J toggle',
  },
  'zh-TW': {
    title: 'VanBlog Agent',
    subtitle: '內建寫作、潤飾、評論審核與站點維運助手',
    demoBanner: '展示站模式：已停用寫入與外部模型呼叫，自架設定 API Key 後即可完整使用。',
    notConfigured: '尚未設定 AI 模型，填寫 OpenAI 相容或 Anthropic API Key 即可開始對話。',
    goConfigure: '前往設定',
    clearChat: '清空對話',
    inputPlaceholder: '輸入指令，如「幫我潤飾目前草稿」或「檢查待審核評論」…',
    send: '發送',
    stop: '停止',
    readOnlyAuto: '唯讀自動 · 寫入需確認',
    approvalTitle: '需要你確認寫入操作',
    approvalHint: '以下操作會修改站點資料，請核對參數後放行：',
    approve: '批准執行',
    reject: '拒絕',
    approved: '已批准執行',
    rejected: '已拒絕',
    contextDraft: '目前草稿',
    contextArticle: '目前文章',
    toolsBadge: '個業務工具',
    hintFooter: 'Enter 發送 · Shift+Enter 換行 · ⌘J 開關面板',
  },
};

function ToolTraceRow({ trace }: { trace: ToolTrace }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="rounded-lg border border-border/80 bg-muted/40 px-2.5 py-1.5 text-xs">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-1.5 text-left cursor-pointer"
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
        <span className="font-mono text-[11px] font-medium text-foreground">{trace.name}</span>
        <span className="ml-auto text-muted-foreground">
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

export interface AgentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AgentDrawer({ open, onOpenChange }: AgentDrawerProps) {
  const { locale } = useAdminLocale();
  const copy = COPY[locale] || COPY['zh-CN'];
  const location = useLocation();
  const navigate = useNavigate();

  const [meta, setMeta] = useState<AgentMeta | null>(null);
  const [skillId, setSkillId] = useState<SkillId>('general');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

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

  // Load agent readiness & skills whenever drawer opens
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

  // Auto-scroll to bottom on new output
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, streaming]);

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

          setTurns((prev) =>
            prev.map((turn) => {
              if (turn.id !== assistantTurnId) return turn;
              const traces = [...(turn.traces || [])];
              if (ev.type === 'text_delta') {
                return { ...turn, content: turn.content + String(ev.delta || '') };
              }
              if (ev.type === 'tool_call') {
                traces.push({
                  id: ev.id,
                  name: ev.name,
                  args: ev.args || {},
                  readOnly: Boolean(ev.readOnly),
                  status: ev.readOnly ? 'running' : 'pending_approval',
                });
                return { ...turn, traces };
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
      { messages: historyMessages, skillId, pageContext },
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

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] dark:bg-black/55" />
        <Dialog.Content
          id="vanblog-agent-drawer"
          aria-describedby={undefined}
          className="fixed top-0 right-0 z-50 flex h-dvh w-[28rem] max-w-[95vw] flex-col border-l border-border bg-card shadow-2xl outline-none"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#3465ef]/12 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff]">
                <Sparkles className="size-4" />
              </div>
              <div className="min-w-0">
                <Dialog.Title className="flex items-center gap-2 text-sm font-semibold">
                  <span>{copy.title}</span>
                  {meta?.model && !meta.isDemo && (
                    <span className="truncate rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground max-w-[140px]">
                      {meta.model}
                    </span>
                  )}
                </Dialog.Title>
                <p className="truncate text-[11px] text-muted-foreground">{copy.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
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

          {/* Skill selector & Context strip */}
          <div className="shrink-0 space-y-2 border-b border-border bg-muted/25 px-4 py-2.5">
            {meta?.skills && meta.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {meta.skills.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSkillId(s.id)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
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
              <span className="inline-flex items-center gap-1">
                <Wrench className="size-3" />
                <span>
                  {meta?.tools?.length ?? 23} {copy.toolsBadge} · {copy.readOnlyAuto}
                </span>
              </span>
              {(pageContext.draftId || pageContext.articleId) && (
                <span className="rounded bg-[#3465ef]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#275adb] dark:text-[#a8c0ff]">
                  {pageContext.draftId
                    ? `${copy.contextDraft} #${pageContext.draftId}`
                    : `${copy.contextArticle} #${pageContext.articleId}`}
                </span>
              )}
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
            className="flex-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-4"
          >
            {turns.length === 0 ? (
              <div className="space-y-3 pt-4">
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
                        className="block w-full rounded-xl border border-border bg-muted/35 px-3 py-2.5 text-left text-xs text-foreground/90 hover:border-[#3465ef]/50 hover:bg-muted/70 transition cursor-pointer"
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
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#3465ef] px-3.5 py-2 text-[13px] leading-relaxed text-white whitespace-pre-wrap break-words">
                      {turn.content}
                    </div>
                  ) : (
                    <div className="w-full space-y-2">
                      {turn.traces && turn.traces.length > 0 && (
                        <div className="space-y-1.5">
                          {turn.traces.map((tr) => (
                            <ToolTraceRow key={tr.id} trace={tr} />
                          ))}
                        </div>
                      )}

                      {turn.content && (
                        <div className="rounded-2xl rounded-bl-sm border border-border bg-muted/35 px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground whitespace-pre-wrap break-words">
                          {turn.content}
                        </div>
                      )}

                      {turn.approval && (
                        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2.5">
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
                                <div className="font-mono font-semibold text-foreground">
                                  {tc.name}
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
                                disabled={streaming}
                                onClick={() =>
                                  handleApproval(turn.id, turn.approval!.approvalId, true)
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#3465ef] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="size-3.5" />
                                <span>{copy.approve}</span>
                              </button>
                              <button
                                type="button"
                                disabled={streaming}
                                onClick={() =>
                                  handleApproval(turn.id, turn.approval!.approvalId, false)
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50 cursor-pointer"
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
          <div className="shrink-0 border-t border-border bg-card p-3 space-y-1.5">
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={copy.inputPlaceholder}
                className="min-h-[44px] max-h-32 flex-1 resize-none rounded-xl border border-border bg-muted/40 px-3 py-2 text-[13px] outline-none focus:border-[#3465ef]"
              />
              {streaming ? (
                <button
                  type="button"
                  onClick={stopStream}
                  title={copy.stop}
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-500 text-white hover:opacity-90 cursor-pointer"
                >
                  <Square className="size-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={!input.trim()}
                  title={copy.send}
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#3465ef] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="size-4" />
                </button>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground text-center">{copy.hintFooter}</div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
