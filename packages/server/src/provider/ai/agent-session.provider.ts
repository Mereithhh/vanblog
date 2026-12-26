import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SettingDocument } from 'src/scheme/setting.schema';

export interface StoredAgentTrace {
  id: string;
  name: string;
  source?: string;
  args: Record<string, any>;
  readOnly: boolean;
  status: 'running' | 'ok' | 'error' | 'pending_approval' | 'rejected';
  summary?: string;
  durationMs?: number;
}

export interface StoredAgentTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
  traces?: StoredAgentTrace[];
  approval?: {
    approvalId: string;
    toolCalls: Array<{
      id: string;
      name: string;
      source?: string;
      args: Record<string, any>;
      description: string;
    }>;
    resolved?: 'approved' | 'rejected';
  };
  statusNote?: string;
  error?: string;
  sessionScope?: string;
  createdAt?: string;
}

export interface AgentSessionSummary {
  id: string;
  title: string;
  skillId: string;
  messageCount: number;
  hasCompactSummary: boolean;
  estimatedTokens: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgentSessionRecord extends AgentSessionSummary {
  autoApprove?: boolean;
  compactSummary?: string;
  compactedUpToTurnId?: string;
  compactedCount?: number;
  turns: StoredAgentTurn[];
}

const MAX_SESSIONS_PER_USER = 50;
const MAX_TURNS_PER_SESSION = 120;
const MAX_TURN_CONTENT_CHARS = 40000;
const MAX_THINKING_CHARS = 16000;
const MAX_TRACE_SUMMARY_CHARS = 500;
const SESSION_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;

function normalizeUserKey(user: any): string {
  const raw = String(user?.id ?? user?.sub ?? '0').trim();
  const safe = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return safe || '0';
}

function indexKey(userKey: string): string {
  return `agent_sessions_index_${userKey}`;
}

function sessionKey(userKey: string, sessionId: string): string {
  return `agent_session_${userKey}_${sessionId}`;
}

function sanitizeTurn(raw: any): StoredAgentTurn | null {
  if (!raw || (raw.role !== 'user' && raw.role !== 'assistant')) return null;
  const id = String(raw.id || '').trim().slice(0, 80);
  if (!id) return null;
  const content = typeof raw.content === 'string' ? raw.content.slice(0, MAX_TURN_CONTENT_CHARS) : '';
  const turn: StoredAgentTurn = {
    id,
    role: raw.role,
    content,
  };
  if (typeof raw.thinking === 'string' && raw.thinking) {
    turn.thinking = raw.thinking.slice(0, MAX_THINKING_CHARS);
  }
  if (typeof raw.statusNote === 'string' && raw.statusNote) {
    turn.statusNote = raw.statusNote.slice(0, 400);
  }
  if (typeof raw.error === 'string' && raw.error) {
    turn.error = raw.error.slice(0, 1000);
  }
  if (typeof raw.sessionScope === 'string' && raw.sessionScope) {
    turn.sessionScope = raw.sessionScope.slice(0, 128);
  }
  if (typeof raw.createdAt === 'string' && raw.createdAt) {
    turn.createdAt = raw.createdAt.slice(0, 40);
  }
  if (Array.isArray(raw.traces) && raw.traces.length > 0) {
    turn.traces = raw.traces.slice(-30).map((tr: any) => ({
      id: String(tr?.id || '').slice(0, 80),
      name: String(tr?.name || '').slice(0, 100),
      ...(typeof tr?.source === 'string' ? { source: tr.source.slice(0, 80) } : {}),
      args: tr?.args && typeof tr.args === 'object' ? tr.args : {},
      readOnly: Boolean(tr?.readOnly),
      status:
        tr?.status === 'running' || tr?.status === 'pending_approval'
          ? 'error'
          : tr?.status === 'ok' || tr?.status === 'rejected'
            ? tr.status
            : 'error',
      ...(typeof tr?.summary === 'string'
        ? { summary: tr.summary.slice(0, MAX_TRACE_SUMMARY_CHARS) }
        : {}),
      ...(typeof tr?.durationMs === 'number' && Number.isFinite(tr.durationMs)
        ? { durationMs: Math.max(0, Math.round(tr.durationMs)) }
        : {}),
    }));
  }
  if (raw.approval && raw.approval.resolved) {
    turn.approval = {
      approvalId: String(raw.approval.approvalId || '').slice(0, 64),
      toolCalls: Array.isArray(raw.approval.toolCalls) ? raw.approval.toolCalls.slice(0, 12) : [],
      resolved: raw.approval.resolved === 'approved' ? 'approved' : 'rejected',
    };
  }
  return turn;
}

function deriveTitle(title: string | undefined, turns: StoredAgentTurn[]): string {
  const clean = String(title || '').trim().replace(/\s+/g, ' ');
  if (clean) return clean.slice(0, 60);
  const firstUser = turns.find((t) => t.role === 'user' && t.content.trim());
  if (!firstUser) return '新对话';
  const line = firstUser.content.trim().replace(/\s+/g, ' ');
  return line.length > 32 ? `${line.slice(0, 32)}…` : line;
}

@Injectable()
export class AgentSessionProvider {
  constructor(
    @InjectModel('Setting')
    private readonly settingModel: Model<SettingDocument>,
  ) {}

  private assertSessionId(sessionId: string): string {
    const clean = String(sessionId || '').trim();
    if (!SESSION_ID_RE.test(clean)) {
      throw new BadRequestException('会话 ID 格式无效');
    }
    return clean;
  }

  private async readIndex(userKey: string): Promise<AgentSessionSummary[]> {
    const doc = (await this.settingModel.findOne({ type: indexKey(userKey) as any }).exec()) as any;
    const raw = doc?.value?.sessions;
    return Array.isArray(raw) ? raw : [];
  }

  private async writeIndex(userKey: string, sessions: AgentSessionSummary[]): Promise<void> {
    const type = indexKey(userKey) as any;
    const existing = await this.settingModel.findOne({ type }).exec();
    const value = { sessions };
    if (existing) {
      await this.settingModel.updateOne({ type }, { value }).exec();
    } else {
      await this.settingModel.create({ type, value });
    }
  }

  async listSessions(user: any): Promise<AgentSessionSummary[]> {
    const uKey = normalizeUserKey(user);
    const items = await this.readIndex(uKey);
    return [...items].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  }

  async getSession(user: any, sessionId: string): Promise<AgentSessionRecord | null> {
    const uKey = normalizeUserKey(user);
    const sid = this.assertSessionId(sessionId);
    const doc = (await this.settingModel.findOne({ type: sessionKey(uKey, sid) as any }).exec()) as any;
    if (!doc?.value || typeof doc.value !== 'object') return null;
    return doc.value as AgentSessionRecord;
  }

  async saveSession(
    user: any,
    sessionId: string,
    payload: {
      title?: string;
      skillId?: string;
      autoApprove?: boolean;
      turns?: any[];
      compactSummary?: string;
      compactedUpToTurnId?: string;
      compactedCount?: number;
      estimatedTokens?: number;
      createdAt?: string;
    },
  ): Promise<AgentSessionSummary> {
    const uKey = normalizeUserKey(user);
    const sid = this.assertSessionId(sessionId);
    const now = new Date().toISOString();

    const turns = (Array.isArray(payload?.turns) ? payload.turns : [])
      .slice(-MAX_TURNS_PER_SESSION)
      .map(sanitizeTurn)
      .filter((t): t is StoredAgentTurn => Boolean(t));

    const existingDoc = (await this.settingModel
      .findOne({ type: sessionKey(uKey, sid) as any })
      .exec()) as any;
    const prev = existingDoc?.value as AgentSessionRecord | undefined;

    const compactSummary =
      typeof payload?.compactSummary === 'string'
        ? payload.compactSummary.slice(0, 12000)
        : prev?.compactSummary || '';

    const record: AgentSessionRecord = {
      id: sid,
      title: deriveTitle(payload?.title ?? prev?.title, turns),
      skillId: String(payload?.skillId || prev?.skillId || 'general').slice(0, 64),
      autoApprove:
        typeof payload?.autoApprove === 'boolean' ? payload.autoApprove : Boolean(prev?.autoApprove),
      messageCount: turns.length,
      hasCompactSummary: Boolean(compactSummary.trim()),
      estimatedTokens:
        typeof payload?.estimatedTokens === 'number' && Number.isFinite(payload.estimatedTokens)
          ? Math.max(0, Math.round(payload.estimatedTokens))
          : 0,
      createdAt: prev?.createdAt || payload?.createdAt || now,
      updatedAt: now,
      ...(compactSummary ? { compactSummary } : {}),
      ...(payload?.compactedUpToTurnId
        ? { compactedUpToTurnId: String(payload.compactedUpToTurnId).slice(0, 80) }
        : prev?.compactedUpToTurnId && compactSummary
          ? { compactedUpToTurnId: prev.compactedUpToTurnId }
          : {}),
      ...(typeof payload?.compactedCount === 'number' && payload.compactedCount > 0
        ? { compactedCount: Math.round(payload.compactedCount) }
        : prev?.compactedCount && compactSummary
          ? { compactedCount: prev.compactedCount }
          : {}),
      turns,
    };

    const type = sessionKey(uKey, sid) as any;
    if (existingDoc) {
      await this.settingModel.updateOne({ type }, { value: record }).exec();
    } else {
      await this.settingModel.create({ type, value: record });
    }

    const summary: AgentSessionSummary = {
      id: record.id,
      title: record.title,
      skillId: record.skillId,
      messageCount: record.messageCount,
      hasCompactSummary: record.hasCompactSummary,
      estimatedTokens: record.estimatedTokens,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };

    const prevIndex = await this.readIndex(uKey);
    const merged = [summary, ...prevIndex.filter((s) => s.id !== sid)];
    const kept = merged.slice(0, MAX_SESSIONS_PER_USER);
    const evicted = merged.slice(MAX_SESSIONS_PER_USER);
    await this.writeIndex(uKey, kept);

    for (const old of evicted) {
      await this.settingModel.deleteOne({ type: sessionKey(uKey, old.id) as any }).exec();
    }

    return summary;
  }

  async renameSession(user: any, sessionId: string, title: string): Promise<AgentSessionSummary | null> {
    const clean = String(title || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!clean) {
      throw new BadRequestException('会话标题不能为空');
    }
    const existing = await this.getSession(user, sessionId);
    if (!existing) return null;
    return this.saveSession(user, sessionId, {
      ...existing,
      title: clean,
    });
  }

  async deleteSession(user: any, sessionId: string): Promise<{ deleted: boolean }> {
    const uKey = normalizeUserKey(user);
    const sid = this.assertSessionId(sessionId);
    await this.settingModel.deleteOne({ type: sessionKey(uKey, sid) as any }).exec();
    const prevIndex = await this.readIndex(uKey);
    const next = prevIndex.filter((s) => s.id !== sid);
    await this.writeIndex(uKey, next);
    return { deleted: next.length !== prevIndex.length };
  }
}
