import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiFetch, getToken } from '@/lib/api';
import { AdminLocale, useAdminLocale } from '@/lib/i18n';

export type SkillId = string;

export interface AgentSkillMeta {
  id: SkillId;
  name: Record<AdminLocale, string>;
  description: Record<AdminLocale, string>;
  suggestions: Record<AdminLocale, string[]>;
  custom?: boolean;
}

export interface AgentMeta {
  sessionScope?: string;
  ready: boolean;
  isDemo: boolean;
  enabled: boolean;
  model: string;
  skills: AgentSkillMeta[];
  tools: Array<{ name: string; description: string; readOnly: boolean }>;
  externalMcpServers?: Array<{ id: string; name: string; url: string; readOnly?: boolean }>;
}

export interface ToolTrace {
  id: string;
  name: string;
  source?: string;
  args: Record<string, any>;
  readOnly: boolean;
  status: 'running' | 'ok' | 'error' | 'pending_approval' | 'rejected';
  summary?: string;
  startedAt?: number;
  durationMs?: number;
}

export interface ApprovalPrompt {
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

export interface ChatTurn {
  sessionScope?: string;
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
  traces?: ToolTrace[];
  approval?: ApprovalPrompt;
  statusNote?: string;
  error?: string;
  createdAt?: string;
}

export interface AgentSessionSummary {
  id: string;
  title: string;
  skillId: SkillId;
  messageCount: number;
  hasCompactSummary: boolean;
  estimatedTokens: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgentContextUsage {
  estimatedTokens: number;
  budgetTokens: number;
  percent: number;
}

export type AgentRunPhase =
  | 'idle'
  | 'connecting'
  | 'thinking'
  | 'tool'
  | 'synthesizing'
  | 'compacting'
  | 'approval';

export interface PageContextInfo {
  route: string;
  articleId?: number;
  draftId?: number;
}

const SESSION_STORAGE_KEY = 'vanblog_studio_agent_session_v1';
const ACTIVE_SESSION_ID_KEY = 'vanblog_studio_agent_active_session_v2';
const DOCK_WIDTH_STORAGE_KEY = 'vanblog_studio_agent_dock_width_v1';
export const DEFAULT_DOCK_WIDTH = 440;
export const MIN_DOCK_WIDTH = 340;
export const MAX_DOCK_WIDTH = 780;
const DEFAULT_BUDGET_TOKENS = 80000;

function createSessionId(): string {
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function estimateClientTokens(text: string): number {
  if (!text) return 0;
  let cjk = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if ((c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf)) cjk++;
  }
  return Math.ceil(cjk * 0.72 + (text.length - cjk) * 0.27);
}

function estimateTurnsTokens(turns: ChatTurn[], compactSummary: string, compactedUpToTurnId?: string): number {
  let startIdx = 0;
  if (compactSummary && compactedUpToTurnId) {
    const idx = turns.findIndex((t) => t.id === compactedUpToTurnId);
    if (idx >= 0) startIdx = idx + 1;
  }
  let total = estimateClientTokens(compactSummary) + 600;
  for (let i = startIdx; i < turns.length; i++) {
    total += 8 + estimateClientTokens(turns[i].content || '');
  }
  return total;
}

interface SavedLocalSession {
  id?: string;
  title?: string;
  skillId: SkillId;
  turns: ChatTurn[];
  compactSummary?: string;
  compactedUpToTurnId?: string;
  compactedCount?: number;
}

function loadSavedSession(): SavedLocalSession {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { id: createSessionId(), skillId: 'general', turns: [] };
    const parsed = JSON.parse(raw);
    const savedId =
      typeof parsed?.id === 'string' && parsed.id.length >= 4
        ? parsed.id
        : localStorage.getItem(ACTIVE_SESSION_ID_KEY) || createSessionId();
    return {
      id: savedId,
      title: typeof parsed?.title === 'string' ? parsed.title : '',
      skillId: typeof parsed?.skillId === 'string' ? parsed.skillId : 'general',
      turns: Array.isArray(parsed?.turns) ? parsed.turns.slice(-120) : [],
      compactSummary: typeof parsed?.compactSummary === 'string' ? parsed.compactSummary : '',
      compactedUpToTurnId:
        typeof parsed?.compactedUpToTurnId === 'string' ? parsed.compactedUpToTurnId : undefined,
      compactedCount: typeof parsed?.compactedCount === 'number' ? parsed.compactedCount : 0,
    };
  } catch {
    return { id: createSessionId(), skillId: 'general', turns: [] };
  }
}

function loadSavedDockWidth(): number {
  try {
    const raw = Number(localStorage.getItem(DOCK_WIDTH_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= MIN_DOCK_WIDTH && raw <= MAX_DOCK_WIDTH) {
      return raw;
    }
  } catch {
    // ignore
  }
  return DEFAULT_DOCK_WIDTH;
}

export function clampDockWidth(width: number): number {
  const viewportCap =
    typeof window !== 'undefined' ? Math.max(MIN_DOCK_WIDTH, Math.floor(window.innerWidth * 0.56)) : MAX_DOCK_WIDTH;
  const maxAllowed = Math.min(MAX_DOCK_WIDTH, viewportCap);
  return Math.max(MIN_DOCK_WIDTH, Math.min(maxAllowed, Math.round(width)));
}

const MUTATED_TOAST: Record<AdminLocale, string> = {
  'zh-CN': 'Agent 已完成站点变更',
  en: 'Agent applied site changes',
  'zh-TW': 'Agent 已完成站點變更',
};

const COMPACT_SUCCESS_TOAST: Record<AdminLocale, (saved: number) => string> = {
  'zh-CN': (saved) => `已压缩早期对话记忆（节省约 ${saved} tokens）`,
  en: (saved) => `Compacted earlier memory (saved ~${saved} tokens)`,
  'zh-TW': (saved) => `已壓縮早期對話記憶（節省約 ${saved} tokens）`,
};

interface AgentContextValue {
  meta: AgentMeta | null;
  refreshMeta: () => void;
  skillId: SkillId;
  setSkillId: (id: SkillId) => void;
  activeSkill: AgentSkillMeta | null;
  turns: ChatTurn[];
  clearTurns: () => void;
  input: string;
  setInput: (v: string) => void;
  streaming: boolean;
  compacting: boolean;
  runPhase: AgentRunPhase;
  runStatusMessage: string;
  activeToolName: string;
  currentStep: number;
  maxSteps: number;
  runStartedAt: number | null;
  autoApprove: boolean;
  setAutoApprove: React.Dispatch<React.SetStateAction<boolean>>;
  pageContext: PageContextInfo;
  sendMessage: (textOverride?: string) => Promise<void>;
  retryLastTurn: () => Promise<void>;
  handleApproval: (turnId: string, approvalId: string, approved: boolean) => Promise<void>;
  stopStream: () => void;
  compactSummary: string;
  compactedUpToTurnId?: string;
  compactedCount: number;
  contextUsage: AgentContextUsage;
  compactMemory: () => Promise<void>;
  clearCompactSummary: () => void;
  sessions: AgentSessionSummary[];
  activeSessionId: string;
  activeSessionTitle: string;
  sessionsLoading: boolean;
  syncStatus: 'idle' | 'saving' | 'saved' | 'local';
  refreshSessions: () => Promise<void>;
  createNewSession: () => void;
  selectSession: (id: string) => Promise<void>;
  renameSession: (id: string, title: string) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  dockOpen: boolean;
  setDockOpen: (open: boolean) => void;
  dockWidth: number;
  setDockWidth: (width: number) => void;
  openFullscreen: () => void;
  dockToSide: () => void;
}

const AgentContext = createContext<AgentContextValue | null>(null);

export function AgentProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useAdminLocale();
  const location = useLocation();
  const navigate = useNavigate();

  const initialSession = useMemo(() => loadSavedSession(), []);
  const [meta, setMeta] = useState<AgentMeta | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string>(initialSession.id || createSessionId());
  const [activeSessionTitle, setActiveSessionTitle] = useState<string>(initialSession.title || '');
  const [sessions, setSessions] = useState<AgentSessionSummary[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'local'>('idle');

  const [skillId, setSkillId] = useState<SkillId>(initialSession.skillId);
  const [turns, setTurns] = useState<ChatTurn[]>(initialSession.turns);
  const [compactSummary, setCompactSummary] = useState<string>(initialSession.compactSummary || '');
  const [compactedUpToTurnId, setCompactedUpToTurnId] = useState<string | undefined>(
    initialSession.compactedUpToTurnId,
  );
  const [compactedCount, setCompactedCount] = useState<number>(initialSession.compactedCount || 0);
  const [serverContextUsage, setServerContextUsage] = useState<AgentContextUsage | null>(null);

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [compacting, setCompacting] = useState(false);
  const [runPhase, setRunPhase] = useState<AgentRunPhase>('idle');
  const [runStatusMessage, setRunStatusMessage] = useState('');
  const [activeToolName, setActiveToolName] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [maxSteps, setMaxSteps] = useState(16);
  const [runStartedAt, setRunStartedAt] = useState<number | null>(null);

  const [autoApprove, setAutoApprove] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [dockWidth, setDockWidthState] = useState<number>(() => loadSavedDockWidth());

  const abortRef = useRef<AbortController | null>(null);
  const lastNonAgentPathRef = useRef<string>('/welcome');
  const turnsRef = useRef<ChatTurn[]>(turns);
  const sessionsFetchedRef = useRef(false);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  useEffect(() => {
    if (!location.pathname.startsWith('/agent')) {
      lastNonAgentPathRef.current = location.pathname + location.search;
    }
  }, [location.pathname, location.search]);

  const setDockWidth = useCallback((width: number) => {
    const clamped = clampDockWidth(width);
    setDockWidthState(clamped);
    try {
      localStorage.setItem(DOCK_WIDTH_STORAGE_KEY, String(clamped));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onResize = () => {
      setDockWidthState((prev) => clampDockWidth(prev));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const contextUsage = useMemo<AgentContextUsage>(() => {
    const localTokens = estimateTurnsTokens(turns, compactSummary, compactedUpToTurnId);
    if (serverContextUsage && turns.length > 0) {
      const est = Math.max(localTokens, serverContextUsage.estimatedTokens);
      const budget = serverContextUsage.budgetTokens || DEFAULT_BUDGET_TOKENS;
      return {
        estimatedTokens: est,
        budgetTokens: budget,
        percent: Math.min(100, Math.round((est / budget) * 100)),
      };
    }
    return {
      estimatedTokens: localTokens,
      budgetTokens: DEFAULT_BUDGET_TOKENS,
      percent: Math.min(100, Math.round((localTokens / DEFAULT_BUDGET_TOKENS) * 100)),
    };
  }, [turns, compactSummary, compactedUpToTurnId, serverContextUsage]);

  // Persist active session cache in localStorage for instant hydration
  useEffect(() => {
    try {
      const compactTurns = turns.slice(-120).map((t) => ({
        ...t,
        approval: t.approval?.resolved ? t.approval : undefined,
      }));
      localStorage.setItem(ACTIVE_SESSION_ID_KEY, activeSessionId);
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          id: activeSessionId,
          title: activeSessionTitle,
          skillId,
          turns: compactTurns,
          compactSummary,
          compactedUpToTurnId,
          compactedCount,
        }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [activeSessionId, activeSessionTitle, skillId, turns, compactSummary, compactedUpToTurnId, compactedCount]);

  const refreshSessions = useCallback(async () => {
    if (!getToken()) return;
    setSessionsLoading(true);
    try {
      const res = await apiFetch<AgentSessionSummary[]>('/api/admin/ai/agent/sessions');
      if (res.statusCode === 200 && Array.isArray(res.data)) {
        setSessions(res.data);
        sessionsFetchedRef.current = true;
      }
    } catch {
      // ignore offline/demo errors
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  const persistCurrentSession = useCallback(
    async (overrides?: {
      id?: string;
      title?: string;
      turns?: ChatTurn[];
      compactSummary?: string;
      compactedUpToTurnId?: string;
      compactedCount?: number;
      skillId?: SkillId;
    }) => {
      const sid = overrides?.id ?? activeSessionId;
      const listTurns = overrides?.turns ?? turnsRef.current;
      if (!sid || listTurns.length === 0 || meta?.isDemo || !getToken()) return;

      const summaryStr = overrides?.compactSummary ?? compactSummary;
      const upToId = overrides?.compactedUpToTurnId !== undefined ? overrides.compactedUpToTurnId : compactedUpToTurnId;
      const cCount = overrides?.compactedCount ?? compactedCount;
      const titleStr = overrides?.title ?? activeSessionTitle;
      const sk = overrides?.skillId ?? skillId;
      const estTokens = estimateTurnsTokens(listTurns, summaryStr, upToId);

      setSyncStatus('saving');
      try {
        const res = await apiFetch<AgentSessionSummary>(`/api/admin/ai/agent/sessions/${encodeURIComponent(sid)}`, {
          method: 'PUT',
          body: {
            title: titleStr || undefined,
            skillId: sk,
            autoApprove,
            turns: listTurns.slice(-120).map((t) => ({
              ...t,
              approval: t.approval?.resolved ? t.approval : undefined,
            })),
            compactSummary: summaryStr,
            compactedUpToTurnId: upToId,
            compactedCount: cCount,
            estimatedTokens: estTokens,
          },
        });
        if (res.statusCode === 200 && res.data) {
          setSyncStatus('saved');
          if (!titleStr && res.data.title) {
            setActiveSessionTitle(res.data.title);
          }
          setSessions((prev) => [res.data!, ...prev.filter((s) => s.id !== res.data!.id)]);
        } else {
          setSyncStatus('local');
        }
      } catch {
        setSyncStatus('local');
      }
    },
    [
      activeSessionId,
      activeSessionTitle,
      autoApprove,
      compactSummary,
      compactedCount,
      compactedUpToTurnId,
      meta?.isDemo,
      skillId,
    ],
  );

  const refreshMeta = useCallback(() => {
    apiFetch<AgentMeta>('/api/admin/ai/agent/meta')
      .then((res) => {
        if (res.statusCode === 200 && res.data) {
          setMeta(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const isAgentRoute = location.pathname.startsWith('/agent');
  useEffect(() => {
    if (dockOpen || isAgentRoute) {
      refreshMeta();
      if (!sessionsFetchedRef.current) {
        refreshSessions();
      }
      const onFocus = () => refreshMeta();
      window.addEventListener('focus', onFocus);
      return () => window.removeEventListener('focus', onFocus);
    }
  }, [dockOpen, isAgentRoute, refreshMeta, refreshSessions]);

  // Global ⌘J / Ctrl+J shortcut: toggle split dock (or dock back when on /agent)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (location.pathname.startsWith('/agent')) {
          setDockOpen(true);
          navigate(lastNonAgentPathRef.current || '/welcome');
        } else {
          setDockOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [location.pathname, navigate]);

  const openFullscreen = useCallback(() => {
    setDockOpen(false);
    navigate('/agent');
  }, [navigate]);

  const dockToSide = useCallback(() => {
    setDockOpen(true);
    navigate(lastNonAgentPathRef.current || '/welcome');
  }, [navigate]);

  const pageContext = useMemo<PageContextInfo>(() => {
    const params = new URLSearchParams(location.search);
    const idNum = Number(params.get('id'));
    const type = params.get('type');
    const ctx: PageContextInfo = {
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

  const buildUncompactedHistory = useCallback(
    (sourceTurns: ChatTurn[], scope?: string) => {
      let startIdx = 0;
      if (compactSummary && compactedUpToTurnId) {
        const idx = sourceTurns.findIndex((t) => t.id === compactedUpToTurnId);
        if (idx >= 0) startIdx = idx + 1;
      }
      const eligible = sourceTurns
        .slice(startIdx)
        .filter((t) => (!scope || !t.sessionScope || t.sessionScope === scope) && t.content.trim());
      return eligible;
    },
    [compactSummary, compactedUpToTurnId],
  );

  const consumeSseStream = useCallback(
    async (
      url: string,
      payload: Record<string, any>,
      assistantTurnId: string,
      sentHistoryTurns: ChatTurn[] = [],
    ) => {
      const ac = new AbortController();
      abortRef.current = ac;
      setStreaming(true);
      setRunPhase('connecting');
      setRunStatusMessage('');
      setActiveToolName('');
      setCurrentStep(1);
      setRunStartedAt(Date.now());

      let latestSummary = compactSummary;
      let latestUpToId = compactedUpToTurnId;
      let latestCompactedCount = compactedCount;
      let awaitingApproval = false;
      let wasAborted = false;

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

            if (ev.type === 'step_start') {
              setCurrentStep(Number(ev.step) || 1);
              if (ev.maxSteps) setMaxSteps(Number(ev.maxSteps));
              continue;
            }

            if (ev.type === 'context_usage') {
              setServerContextUsage({
                estimatedTokens: Number(ev.estimatedTokens) || 0,
                budgetTokens: Number(ev.budgetTokens) || DEFAULT_BUDGET_TOKENS,
                percent: Number(ev.percent) || 0,
              });
              continue;
            }

            if (ev.type === 'compacted' && typeof ev.summary === 'string') {
              latestSummary = ev.summary;
              latestCompactedCount = (latestCompactedCount || 0) + (Number(ev.compactedCount) || 0);
              const splitIdx = Number(ev.keptFromIndex);
              if (Number.isFinite(splitIdx) && splitIdx > 0 && sentHistoryTurns[splitIdx - 1]) {
                latestUpToId = sentHistoryTurns[splitIdx - 1].id;
              }
              setCompactSummary(latestSummary);
              setCompactedCount(latestCompactedCount);
              if (latestUpToId) setCompactedUpToTurnId(latestUpToId);
              const saved = Math.max(0, (Number(ev.tokensBefore) || 0) - (Number(ev.tokensAfter) || 0));
              toast.success((COMPACT_SUCCESS_TOAST[locale] || COMPACT_SUCCESS_TOAST['zh-CN'])(saved));
              continue;
            }

            if (ev.type === 'status') {
              if (ev.phase) setRunPhase(ev.phase);
              if (ev.message) setRunStatusMessage(String(ev.message));
              if (!ev.phase) {
                setTurns((prev) =>
                  prev.map((turn) =>
                    turn.id === assistantTurnId ? { ...turn, statusNote: String(ev.message || '') } : turn,
                  ),
                );
              }
              continue;
            }

            if (ev.type === 'thinking_delta') {
              setRunPhase('thinking');
            } else if (ev.type === 'text_delta') {
              setRunPhase('synthesizing');
              setActiveToolName('');
            } else if (ev.type === 'tool_call') {
              setRunPhase(ev.readOnly || autoApprove ? 'tool' : 'approval');
              setActiveToolName(String(ev.name || ''));
            } else if (ev.type === 'tool_result') {
              setActiveToolName('');
              setRunPhase('synthesizing');
            } else if (ev.type === 'approval_required') {
              awaitingApproval = true;
              setRunPhase('approval');
              setActiveToolName('');
            }

            if (ev.type === 'done' && Array.isArray(ev.mutatedTools) && ev.mutatedTools.length > 0) {
              window.dispatchEvent(
                new CustomEvent('vanblog:agent-mutated', { detail: { tools: ev.mutatedTools } }),
              );
              toast.success(`${MUTATED_TOAST[locale] || MUTATED_TOAST['zh-CN']} (${ev.mutatedTools.join(', ')})`);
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
                if (ev.type === 'tool_call') {
                  traces.push({
                    id: ev.id,
                    name: ev.name,
                    source: ev.source,
                    args: ev.args || {},
                    readOnly: Boolean(ev.readOnly),
                    status: ev.readOnly || autoApprove ? 'running' : 'pending_approval',
                    startedAt: typeof ev.startedAt === 'number' ? ev.startedAt : Date.now(),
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
                  const durationMs =
                    typeof ev.durationMs === 'number'
                      ? ev.durationMs
                      : idx >= 0 && traces[idx].startedAt
                        ? Date.now() - traces[idx].startedAt!
                        : undefined;
                  if (idx >= 0) {
                    traces[idx] = {
                      ...traces[idx],
                      status: nextStatus,
                      summary: ev.summary,
                      durationMs,
                    };
                  } else {
                    traces.push({
                      id: ev.id,
                      name: ev.name,
                      source: ev.source,
                      args: {},
                      readOnly: false,
                      status: nextStatus,
                      summary: ev.summary,
                      durationMs,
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
        if (err?.name === 'AbortError') {
          wasAborted = true;
        } else {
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
        if (!awaitingApproval) {
          const stoppedSummary = locale === 'en' ? 'Stopped' : '已停止';
          setTurns((prev) =>
            prev.map((turn) => {
              if (turn.id !== assistantTurnId) return turn;
              const hasRunning = turn.traces?.some((tr) => tr.status === 'running');
              const nextTraces = hasRunning
                ? turn.traces!.map((tr) =>
                    tr.status === 'running'
                      ? { ...tr, status: 'error' as const, summary: tr.summary || stoppedSummary }
                      : tr,
                  )
                : turn.traces;
              if (!hasRunning && !(wasAborted && !turn.content && !turn.error)) return turn;
              return {
                ...turn,
                traces: nextTraces,
                ...(wasAborted && !turn.content && !turn.error
                  ? { statusNote: locale === 'en' ? 'Generation stopped' : '已停止生成' }
                  : {}),
              };
            }),
          );
        }
        setStreaming(false);
        setRunPhase(awaitingApproval ? 'approval' : 'idle');
        setRunStatusMessage('');
        setActiveToolName('');
        setRunStartedAt(null);
        // Save session to server once the turn finishes (microtask ensures turnsRef is updated)
        setTimeout(() => {
          persistCurrentSession({
            compactSummary: latestSummary,
            compactedUpToTurnId: latestUpToId,
            compactedCount: latestCompactedCount,
          });
        }, 60);
      }
    },
    [autoApprove, compactSummary, compactedCount, compactedUpToTurnId, locale, persistCurrentSession],
  );

  const createNewSession = useCallback(() => {
    if (streaming || compacting) return;
    const nextId = createSessionId();
    setActiveSessionId(nextId);
    setActiveSessionTitle('');
    setTurns([]);
    setCompactSummary('');
    setCompactedUpToTurnId(undefined);
    setCompactedCount(0);
    setServerContextUsage(null);
    setRunPhase('idle');
    setSyncStatus('idle');
  }, [streaming, compacting]);

  const compactMemory = useCallback(async () => {
    if (streaming || compacting) return;
    const scope = meta?.sessionScope;
    const eligible = buildUncompactedHistory(turnsRef.current, scope);
    if (eligible.length <= 2) {
      toast.info(
        locale === 'en'
          ? 'Conversation is still short; no compaction needed yet.'
          : locale === 'zh-TW'
            ? '目前對話較短，暫時不需要壓縮記憶。'
            : '当前对话较短，暂时不需要压缩记忆。',
      );
      return;
    }

    setCompacting(true);
    setRunPhase('compacting');
    setRunStartedAt(Date.now());
    try {
      const keepRecent = Math.min(6, Math.max(2, eligible.length - 2));
      const res = await apiFetch<{
        summary: string;
        compactedCount: number;
        keptFromIndex: number;
        tokensBefore: number;
        tokensAfter: number;
      }>('/api/admin/ai/agent/compact', {
        method: 'POST',
        body: {
          messages: eligible.map((t) => ({ role: t.role, content: t.content })),
          existingSummary: compactSummary || undefined,
          keepRecent,
        },
      });
      if (res.statusCode === 200 && res.data?.summary) {
        const splitIdx = res.data.keptFromIndex;
        const upToTurn = splitIdx > 0 ? eligible[splitIdx - 1] : eligible[eligible.length - 1];
        const nextCount = compactedCount + (res.data.compactedCount || 0);
        setCompactSummary(res.data.summary);
        setCompactedUpToTurnId(upToTurn?.id);
        setCompactedCount(nextCount);
        setServerContextUsage({
          estimatedTokens: res.data.tokensAfter,
          budgetTokens: DEFAULT_BUDGET_TOKENS,
          percent: Math.min(100, Math.round((res.data.tokensAfter / DEFAULT_BUDGET_TOKENS) * 100)),
        });
        const saved = Math.max(0, (res.data.tokensBefore || 0) - (res.data.tokensAfter || 0));
        toast.success((COMPACT_SUCCESS_TOAST[locale] || COMPACT_SUCCESS_TOAST['zh-CN'])(saved));
        await persistCurrentSession({
          compactSummary: res.data.summary,
          compactedUpToTurnId: upToTurn?.id,
          compactedCount: nextCount,
        });
      } else {
        toast.error(res.message || '压缩记忆失败');
      }
    } catch (err: any) {
      toast.error(err?.message || '压缩记忆失败');
    } finally {
      setCompacting(false);
      setRunPhase('idle');
      setRunStartedAt(null);
    }
  }, [
    buildUncompactedHistory,
    compactSummary,
    compactedCount,
    compacting,
    locale,
    meta?.sessionScope,
    persistCurrentSession,
    streaming,
  ]);

  const clearCompactSummary = useCallback(() => {
    if (streaming || compacting) return;
    setCompactSummary('');
    setCompactedUpToTurnId(undefined);
    setCompactedCount(0);
    setTimeout(() => {
      persistCurrentSession({ compactSummary: '', compactedUpToTurnId: '', compactedCount: 0 });
    }, 30);
  }, [streaming, compacting, persistCurrentSession]);

  const sendMessage = useCallback(
    async (textOverride?: string) => {
      const content = (textOverride ?? input).trim();
      if (!content || streaming || compacting) return;

      // Built-in slash commands
      if (content === '/compact') {
        setInput('');
        await compactMemory();
        return;
      }
      if (content === '/new' || content === '/clear') {
        setInput('');
        createNewSession();
        return;
      }

      setInput('');

      const sessionScope = meta?.sessionScope;
      const nowIso = new Date().toISOString();
      const userTurn: ChatTurn = {
        sessionScope,
        id: `u_${Date.now()}`,
        role: 'user',
        content,
        createdAt: nowIso,
      };
      const assistantTurn: ChatTurn = {
        sessionScope,
        id: `a_${Date.now() + 1}`,
        role: 'assistant',
        content: '',
        traces: [],
        createdAt: nowIso,
      };

      const prevEligible = buildUncompactedHistory(turnsRef.current, sessionScope);
      const sentTurns = [...prevEligible, userTurn];
      const historyMessages = sentTurns.map((t) => ({ role: t.role, content: t.content }));

      if (!activeSessionTitle && turnsRef.current.length === 0) {
        const autoTitle = content.replace(/\s+/g, ' ');
        setActiveSessionTitle(autoTitle.length > 32 ? `${autoTitle.slice(0, 32)}…` : autoTitle);
      }

      setTurns((prev) => [...prev, userTurn, assistantTurn]);
      await consumeSseStream(
        '/api/admin/ai/agent/chat',
        {
          messages: historyMessages,
          sessionScope,
          skillId,
          pageContext,
          autoApprove,
          compactSummary: compactSummary || undefined,
          autoCompact: true,
        },
        assistantTurn.id,
        sentTurns,
      );
    },
    [
      activeSessionTitle,
      autoApprove,
      buildUncompactedHistory,
      compactMemory,
      compactSummary,
      compacting,
      consumeSseStream,
      createNewSession,
      input,
      meta?.sessionScope,
      pageContext,
      skillId,
      streaming,
    ],
  );

  const retryLastTurn = useCallback(async () => {
    if (streaming || compacting) return;
    const current = turnsRef.current;
    let lastUserIdx = -1;
    for (let i = current.length - 1; i >= 0; i--) {
      if (current[i].role === 'user') {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx < 0) return;
    const prompt = current[lastUserIdx].content;
    const trimmed = current.slice(0, lastUserIdx);
    if (compactedUpToTurnId && !trimmed.some((t) => t.id === compactedUpToTurnId)) {
      setCompactedUpToTurnId(undefined);
    }
    turnsRef.current = trimmed;
    setTurns(trimmed);
    await sendMessage(prompt);
  }, [streaming, compacting, compactedUpToTurnId, sendMessage]);

  const handleApproval = useCallback(
    async (turnId: string, approvalId: string, approved: boolean) => {
      if (streaming) return;
      const now = Date.now();
      setTurns((prev) =>
        prev.map((t) => {
          if (t.id !== turnId || !t.approval) return t;
          const nextTraces = t.traces?.map((tr) =>
            tr.status === 'pending_approval'
              ? {
                  ...tr,
                  status: (approved ? 'running' : 'rejected') as ToolTrace['status'],
                  ...(approved ? { startedAt: now } : {}),
                }
              : tr,
          );
          return {
            ...t,
            traces: nextTraces,
            approval: { ...t.approval, resolved: approved ? 'approved' : 'rejected' },
          };
        }),
      );
      await consumeSseStream('/api/admin/ai/agent/approve', { approvalId, approved }, turnId);
    },
    [streaming, consumeSseStream],
  );

  const selectSession = useCallback(
    async (id: string) => {
      if (streaming || compacting || id === activeSessionId) return;
      try {
        const res = await apiFetch<any>(`/api/admin/ai/agent/sessions/${encodeURIComponent(id)}`);
        if (res.statusCode === 200 && res.data) {
          setActiveSessionId(res.data.id);
          setActiveSessionTitle(res.data.title || '');
          setSkillId(res.data.skillId || 'general');
          setTurns(Array.isArray(res.data.turns) ? res.data.turns : []);
          setCompactSummary(res.data.compactSummary || '');
          setCompactedUpToTurnId(res.data.compactedUpToTurnId || undefined);
          setCompactedCount(Number(res.data.compactedCount) || 0);
          setServerContextUsage(null);
          setRunPhase('idle');
          setSyncStatus('saved');
        }
      } catch {
        toast.error('加载历史对话失败');
      }
    },
    [streaming, compacting, activeSessionId],
  );

  const renameSession = useCallback(
    async (id: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      if (id === activeSessionId) setActiveSessionTitle(clean);
      setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, title: clean } : s)));
      if (meta?.isDemo || !getToken()) return;
      try {
        await apiFetch(`/api/admin/ai/agent/sessions/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { title: clean },
        });
      } catch {
        // ignore
      }
    },
    [activeSessionId, meta?.isDemo],
  );

  const deleteSession = useCallback(
    async (id: string) => {
      if (streaming || compacting) return;
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (id === activeSessionId) {
        createNewSession();
      }
      if (meta?.isDemo || !getToken()) return;
      try {
        await apiFetch(`/api/admin/ai/agent/sessions/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      } catch {
        // ignore
      }
    },
    [activeSessionId, compacting, createNewSession, meta?.isDemo, streaming],
  );

  const stopStream = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearTurns = useCallback(() => {
    if (!streaming && !compacting) {
      createNewSession();
    }
  }, [streaming, compacting, createNewSession]);

  const value = useMemo<AgentContextValue>(
    () => ({
      meta,
      refreshMeta,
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
      activeSessionTitle,
      sessionsLoading,
      syncStatus,
      refreshSessions,
      createNewSession,
      selectSession,
      renameSession,
      deleteSession,
      dockOpen,
      setDockOpen,
      dockWidth,
      setDockWidth,
      openFullscreen,
      dockToSide,
    }),
    [
      meta,
      refreshMeta,
      skillId,
      activeSkill,
      turns,
      clearTurns,
      input,
      streaming,
      compacting,
      runPhase,
      runStatusMessage,
      activeToolName,
      currentStep,
      maxSteps,
      runStartedAt,
      autoApprove,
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
      activeSessionTitle,
      sessionsLoading,
      syncStatus,
      refreshSessions,
      createNewSession,
      selectSession,
      renameSession,
      deleteSession,
      dockOpen,
      dockWidth,
      setDockWidth,
      openFullscreen,
      dockToSide,
    ],
  );

  return <AgentContext.Provider value={value}>{children}</AgentContext.Provider>;
}

export function useAgentSession() {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error('useAgentSession must be used inside AgentProvider');
  return ctx;
}
