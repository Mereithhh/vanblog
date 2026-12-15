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
}

export interface PageContextInfo {
  route: string;
  articleId?: number;
  draftId?: number;
}

const SESSION_STORAGE_KEY = 'vanblog_studio_agent_session_v1';
const DOCK_WIDTH_STORAGE_KEY = 'vanblog_studio_agent_dock_width_v1';
export const DEFAULT_DOCK_WIDTH = 440;
export const MIN_DOCK_WIDTH = 340;
export const MAX_DOCK_WIDTH = 780;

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
  autoApprove: boolean;
  setAutoApprove: React.Dispatch<React.SetStateAction<boolean>>;
  pageContext: PageContextInfo;
  sendMessage: (textOverride?: string) => Promise<void>;
  handleApproval: (turnId: string, approvalId: string, approved: boolean) => Promise<void>;
  stopStream: () => void;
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
  const [skillId, setSkillId] = useState<SkillId>(initialSession.skillId);
  const [turns, setTurns] = useState<ChatTurn[]>(initialSession.turns);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [autoApprove, setAutoApprove] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [dockWidth, setDockWidthState] = useState<number>(() => loadSavedDockWidth());

  const abortRef = useRef<AbortController | null>(null);
  const lastNonAgentPathRef = useRef<string>('/welcome');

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

  // Re-clamp dock width on window resize so main content always remains usable
  useEffect(() => {
    const onResize = () => {
      setDockWidthState((prev) => clampDockWidth(prev));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Persist session in localStorage
  useEffect(() => {
    try {
      const compact = turns.slice(-30).map((t) => ({
        ...t,
        approval: t.approval?.resolved ? t.approval : undefined,
      }));
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ skillId, turns: compact }));
    } catch {
      // ignore storage quota errors
    }
  }, [skillId, turns]);

  const refreshMeta = useCallback(() => {
    apiFetch<AgentMeta>('/api/admin/ai/agent/meta')
      .then((res) => {
        if (res.statusCode === 200 && res.data) {
          setMeta(res.data);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch meta whenever dock opens or user navigates to /agent
  const isAgentRoute = location.pathname.startsWith('/agent');
  useEffect(() => {
    if (dockOpen || isAgentRoute) {
      refreshMeta();
    }
  }, [dockOpen, isAgentRoute, refreshMeta]);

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

  const consumeSseStream = useCallback(
    async (url: string, payload: Record<string, any>, assistantTurnId: string) => {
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
    },
    [autoApprove, locale],
  );

  const sendMessage = useCallback(
    async (textOverride?: string) => {
      const content = (textOverride ?? input).trim();
      if (!content || streaming) return;
      setInput('');

      const sessionScope = meta?.sessionScope;
      const userTurn: ChatTurn = {
        sessionScope,
        id: `u_${Date.now()}`,
        role: 'user',
        content,
      };
      const assistantTurn: ChatTurn = {
        sessionScope,
        id: `a_${Date.now() + 1}`,
        role: 'assistant',
        content: '',
        traces: [],
      };

      const historyMessages = [
        ...turns
          .filter((t) => sessionScope && t.sessionScope === sessionScope && t.content.trim())
          .map((t) => ({ role: t.role, content: t.content })),
        { role: 'user' as const, content },
      ];

      setTurns((prev) => [...prev, userTurn, assistantTurn]);
      await consumeSseStream(
        '/api/admin/ai/agent/chat',
        { messages: historyMessages, sessionScope, skillId, pageContext, autoApprove },
        assistantTurn.id,
      );
    },
    [input, streaming, turns, meta, skillId, pageContext, autoApprove, consumeSseStream],
  );

  const handleApproval = useCallback(
    async (turnId: string, approvalId: string, approved: boolean) => {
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
    },
    [streaming, consumeSseStream],
  );

  const stopStream = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearTurns = useCallback(() => {
    if (!streaming) setTurns([]);
  }, [streaming]);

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
      autoApprove,
      setAutoApprove,
      pageContext,
      sendMessage,
      handleApproval,
      stopStream,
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
      autoApprove,
      pageContext,
      sendMessage,
      handleApproval,
      stopStream,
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
