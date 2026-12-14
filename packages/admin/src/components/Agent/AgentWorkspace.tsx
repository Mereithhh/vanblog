import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  Bot,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Loader2,
  Maximize2,
  PanelRight,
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
import { useNavigate } from 'react-router-dom';
import {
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
    demoBanner: string;
    notConfigured: string;
    goConfigure: string;
    clearChat: string;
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
    openFullscreen: string;
    dockToSide: string;
    resizeHint: string;
    skillsTitle: string;
    safetyTitle: string;
    capabilitiesTitle: string;
    hintDock: string;
    hintFullscreen: string;
  }
> = {
  'zh-CN': {
    title: 'VanBlog Agent',
    subtitle: '写作润色 · 数据分析 · 站点配置 · 外接 MCP',
    demoBanner: '演示站模式：已禁用写入与外部模型调用，自部署配置 API Key 后即可完整使用。',
    notConfigured: '尚未配置 AI 模型，配好 DeepSeek / OpenAI / Anthropic API Key 即可开箱对话。',
    goConfigure: '配置模型 & MCP',
    clearChat: '清空对话',
    inputPlaceholder: '输入指令：分析流量、改配置、写稿、审评论或调用外接 MCP…',
    send: '发送',
    stop: '停止',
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
    toolsBadge: '原生工具',
    externalMcp: '外部 MCP',
    thinkingLabel: '思考过程',
    openFullscreen: '全屏工作台',
    dockToSide: '切回分栏停靠',
    resizeHint: '拖动调整宽度（双击还原）',
    skillsTitle: '运营技能 (Skills)',
    safetyTitle: '执行安全策略',
    capabilitiesTitle: '已接入能力',
    hintDock: 'Enter 发送 · Shift+Enter 换行 · 拖动左边缘可调宽 · ⌘J 开关',
    hintFullscreen: 'Enter 发送 · Shift+Enter 换行 · ⌘J 切回分栏停靠模式',
  },
  en: {
    title: 'VanBlog Agent',
    subtitle: 'Writing · Analytics · Site Config · Custom MCP',
    demoBanner: 'Demo mode: live LLM calls and writes are disabled. Self-host and add an API key to unlock.',
    notConfigured: 'No AI model configured yet. Add a DeepSeek, OpenAI, or Anthropic key to start.',
    goConfigure: 'Model & MCP Settings',
    clearChat: 'Clear',
    inputPlaceholder: 'Analyze traffic, edit site/theme/plugins, draft a post, or run MCP tools…',
    send: 'Send',
    stop: 'Stop',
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
    toolsBadge: 'native tools',
    externalMcp: 'ext MCP',
    thinkingLabel: 'Reasoning',
    openFullscreen: 'Full-screen Studio',
    dockToSide: 'Dock to Split Pane',
    resizeHint: 'Drag to resize (double-click to reset)',
    skillsTitle: 'Agent Skills',
    safetyTitle: 'Safety Guardrail',
    capabilitiesTitle: 'Connected Capabilities',
    hintDock: 'Enter send · Shift+Enter newline · Drag edge to resize · ⌘J toggle',
    hintFullscreen: 'Enter send · Shift+Enter newline · ⌘J dock side-by-side',
  },
  'zh-TW': {
    title: 'VanBlog Agent',
    subtitle: '寫作潤飾 · 資料分析 · 站點設定 · 外接 MCP',
    demoBanner: '展示站模式：已停用寫入與外部模型呼叫，自架設定 API Key 後即可完整使用。',
    notConfigured: '尚未設定 AI 模型，填寫 DeepSeek / OpenAI / Anthropic API Key 即可開始對話。',
    goConfigure: '設定模型 & MCP',
    clearChat: '清空對話',
    inputPlaceholder: '輸入指令：分析流量、改設定、寫稿、審評論或呼叫外接 MCP…',
    send: '發送',
    stop: '停止',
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
    toolsBadge: '原生工具',
    externalMcp: '外部 MCP',
    thinkingLabel: '思考過程',
    openFullscreen: '全螢幕工作台',
    dockToSide: '切回分欄停靠',
    resizeHint: '拖曳調整寬度（雙擊還原）',
    skillsTitle: '營運技能 (Skills)',
    safetyTitle: '執行安全策略',
    capabilitiesTitle: '已接入能力',
    hintDock: 'Enter 發送 · Shift+Enter 換行 · 拖曳左邊緣可調寬 · ⌘J 開關',
    hintFullscreen: 'Enter 發送 · Shift+Enter 換行 · ⌘J 切回分欄停靠模式',
  },
};

function renderSafeMarkdown(md: string): string {
  const rawHtml = marked.parse(md || '', { async: false, gfm: true, breaks: true }) as string;
  return DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['target', 'rel'],
  });
}

function AgentMarkdown({ content, spacious = false }: { content: string; spacious?: boolean }) {
  const html = useMemo(() => renderSafeMarkdown(content), [content]);
  return (
    <div
      className={cn(
        'agent-md leading-relaxed text-foreground break-words [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_h1]:text-base [&_h1]:font-semibold [&_h1]:mt-3 [&_h1]:mb-1.5 [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:mt-2.5 [&_h2]:mb-1 [&_h3]:text-[13px] [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-4 [&_ol]:my-1.5 [&_li]:my-0.5 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11.5px] [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border/70 [&_pre]:bg-card [&_pre]:p-2.5 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:my-2.5 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_table]:block [&_table]:overflow-x-auto [&_th]:border [&_th]:border-border [&_th]:bg-muted/70 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#3465ef]/50 [&_blockquote]:pl-2.5 [&_blockquote]:text-muted-foreground [&_a]:text-[#275adb] [&_a]:underline dark:[&_a]:text-[#8eb0ff]',
        spacious ? 'text-[14px]' : 'text-[13px]',
      )}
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
        <div className="mt-1.5 border-t border-border/60 pt-1.5 text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap break-words max-h-56 overflow-y-auto">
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
    autoApprove,
    setAutoApprove,
    pageContext,
    sendMessage,
    handleApproval,
    stopStream,
    openFullscreen,
    dockToSide,
  } = useAgentSession();

  const scrollRef = useRef<HTMLDivElement>(null);
  const isFullscreen = mode === 'fullscreen';
  const extMcpCount = meta?.externalMcpServers?.length || 0;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(id);
  }, [turns, streaming, mode]);

  const goSettings = () => {
    onClose?.();
    navigate('/site/setting?tab=ai');
  };

  const conversationBody = (
    <div
      ref={scrollRef}
      className={cn(
        'flex-1 min-h-0 overflow-y-auto overscroll-contain',
        isFullscreen ? 'px-4 sm:px-8 py-6' : 'px-3.5 sm:px-4 py-4',
      )}
    >
      <div className={cn('space-y-4', isFullscreen && 'max-w-4xl mx-auto w-full')}>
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
                    onClick={() => sendMessage(promptText)}
                    className={cn(
                      'block w-full rounded-xl border border-border bg-muted/30 text-left text-foreground/90 hover:border-[#3465ef]/55 hover:bg-muted/65 transition cursor-pointer',
                      isFullscreen ? 'px-4 py-3 text-[13px] leading-snug' : 'px-3.5 py-2.5 text-xs',
                    )}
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
                <div
                  className={cn(
                    'rounded-2xl rounded-br-sm bg-[#3465ef] text-white whitespace-pre-wrap break-words leading-relaxed',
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
                    <div
                      className={cn(
                        'rounded-2xl rounded-bl-sm border border-border bg-muted/30 overflow-hidden',
                        isFullscreen ? 'px-5 py-3.5' : 'px-3.5 py-2.5',
                      )}
                    >
                      <AgentMarkdown content={turn.content} spacious={isFullscreen} />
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
    </div>
  );

  const composerBar = (
    <div
      className={cn(
        'shrink-0 border-t border-border bg-card',
        isFullscreen
          ? 'px-4 sm:px-8 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]'
          : 'px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
      )}
    >
      <div className={cn('space-y-1.5', isFullscreen && 'max-w-4xl mx-auto w-full')}>
        <div className="flex items-end gap-2">
          <textarea
            rows={isFullscreen ? 2 : 2}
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
            className={cn(
              'min-h-[44px] max-h-36 flex-1 resize-none rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 outline-none focus:border-[#3465ef]',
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
              disabled={!input.trim()}
              title={copy.send}
              className="grid size-11 sm:size-10 shrink-0 place-items-center rounded-xl bg-[#3465ef] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <Send className="size-4" />
            </button>
          )}
        </div>
        <div className="hidden sm:block text-[10px] text-muted-foreground text-center">
          {isFullscreen ? copy.hintFullscreen : copy.hintDock}
        </div>
      </div>
    </div>
  );

  const banners = (
    <>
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
            onClick={goSettings}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-foreground px-2.5 py-1 text-[11px] font-medium text-background hover:opacity-90 cursor-pointer"
          >
            <Settings className="size-3" />
            <span>{copy.goConfigure}</span>
          </button>
        </div>
      )}
    </>
  );

  // Fullscreen Studio mode: spacious 2-column workspace (left Skills/Capabilities rail + center canvas)
  if (isFullscreen) {
    return (
      <div
        data-testid="agent-fullscreen-workspace"
        className="flex h-full min-h-0 flex-col bg-background"
      >
        {/* Top bar */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#3465ef]/12 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff]">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate">
                  {copy.title}
                </h1>
                {meta?.model && !meta.isDemo && (
                  <span className="hidden sm:inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {meta.model}
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">{copy.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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
                disabled={streaming}
                title={copy.clearChat}
                className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        </header>

        {banners}

        {/* Mobile/Tablet compact skill strip */}
        {meta?.skills && meta.skills.length > 0 && (
          <div className="xl:hidden shrink-0 border-b border-border bg-muted/25 px-4 py-2 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Desktop Skills & Capabilities Rail */}
          <aside className="hidden xl:flex w-68 shrink-0 flex-col border-r border-border bg-muted/15 overflow-y-auto p-4 space-y-5">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
                {copy.skillsTitle}
              </div>
              <div className="space-y-1.5">
                {(meta?.skills || []).map((s) => {
                  const active = skillId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSkillId(s.id)}
                      className={cn(
                        'w-full rounded-xl border p-2.5 text-left transition cursor-pointer',
                        active
                          ? 'border-[#3465ef]/50 bg-[#3465ef]/10 dark:border-[#729aff]/45 dark:bg-[#729aff]/14'
                          : 'border-transparent bg-card/70 hover:border-border hover:bg-card',
                      )}
                    >
                      <div
                        className={cn(
                          'text-xs font-semibold',
                          active ? 'text-[#275adb] dark:text-[#a8c0ff]' : 'text-foreground',
                        )}
                      >
                        {s.name[locale] || s.name['zh-CN']}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2 leading-snug">
                        {s.description[locale] || s.description['zh-CN']}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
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
              <div className="space-y-2 border-t border-border pt-4">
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
          </aside>

          {/* Main conversation column */}
          <div className="flex flex-1 min-w-0 flex-col bg-background">
            {conversationBody}
            {composerBar}
          </div>
        </div>
      </div>
    );
  }

  // Dock mode (side-by-side non-blocking desktop pane OR mobile bottom sheet body)
  return (
    <div data-testid="agent-dock-panel" className="flex h-full min-h-0 flex-col bg-card">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#3465ef]/12 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff]">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="shrink-0">{copy.title}</span>
              {meta?.model && !meta.isDemo && (
                <span className="hidden sm:inline-block truncate rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground max-w-[130px]">
                  {meta.model}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">{copy.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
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
              disabled={streaming}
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

      {/* Skill selector & Capabilities strip */}
      <div className="shrink-0 space-y-2 border-b border-border bg-muted/25 px-3.5 py-2">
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

      {banners}
      {conversationBody}
      {composerBar}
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
