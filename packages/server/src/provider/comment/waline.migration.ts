import { BadRequestException } from '@nestjs/common';
import { CommentDocument } from '../../scheme/comment.schema';
import {
  normalizeCommentUrl,
  parseUserAgentSummary,
  renderCommentMarkdown,
  resolveCommentAvatar,
  sanitizeLinkUrl,
} from './comment.utils';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
function key(value: any): string {
  if (value?.toHexString instanceof Function) return value.toHexString();
  return typeof value === 'number' ? String(value) : text(value?.$oid ?? value);
}
const identity = (row: any) => key(row?.objectId ?? row?._id ?? row?.id);
function date(value: any) {
  const raw = value?.$date ?? value;
  const result = new Date(raw?.$numberLong ? Number(raw.$numberLong) : raw);
  return Number.isFinite(+result) ? result : new Date();
}
function path(url: string) {
  try {
    return normalizeCommentUrl(/^https?:\/\//i.test(url) ? new URL(url).pathname : url);
  } catch {
    return '';
  }
}

export function planWalineImport(payload: any, existing: CommentDocument[], nextId: number) {
  const tables = payload?.data ?? payload;
  const records = Array.isArray(tables) ? tables : tables?.Comment;
  if (
    !Array.isArray(records) ||
    (payload?.type && payload.type !== 'waline') ||
    (payload?.version != null && payload.version !== 1)
  ) {
    throw new BadRequestException('请选择 Waline 导出的版本 1 JSON 文件或评论数组');
  }
  const users = new Map<string, any>();
  if (Array.isArray(tables.Users))
    for (const user of tables.Users) {
      if (identity(user)) users.set(identity(user), user);
    }
  const known = new Map<string, { id: number; rid?: number; url: string }>();
  for (const row of existing) if (row.legacyId) known.set(row.legacyId, row);
  const pending = new Map<string, { row: any; url: string; parent: string; raw: string }>();
  let skipped = 0;
  for (const row of records) {
    const id = identity(row);
    if (!id) continue;
    if (known.has(id) || pending.has(id)) {
      skipped++;
      continue;
    }
    const raw = text(row.rawComment) || text(row.comment);
    const url = path(text(row.url));
    if (!raw || !url || !text(row.url)) continue;
    const pid = key(row.pid);
    const rid = key(row.rid);
    const parent = pid && pid !== '0' ? pid : rid === '0' ? '' : rid;
    pending.set(id, { row, url, parent, raw });
  }

  // Resolve parents first even when the export is unordered. Leave cycles,
  // missing parents and cross-page references out instead of publishing them as roots.
  const children = new Map<string, string[]>();
  const queue: string[] = [];
  for (const [id, { parent }] of pending) {
    if (!parent || known.has(parent)) queue.push(id);
    else {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(id);
    }
  }
  const rows: Partial<CommentDocument>[] = [];
  for (const legacyId of queue) {
    const { row, url, parent, raw } = pending.get(legacyId);
    const target = known.get(parent);
    if (parent && target?.url !== url) continue;
    const user = users.get(key(row.user_id));
    const mail = text(user?.email) || text(row.mail);
    const ua = text(row.ua);
    const createdAt = date(row.insertedAt ?? row.createdAt);
    const id = nextId++;
    const rid = target?.rid || target?.id;
    const like = Number(row.like);
    rows.push({
      legacyId,
      id,
      url,
      pid: target?.id,
      rid,
      nick: text(user?.display_name) || text(row.nick) || '匿名',
      mail,
      link: sanitizeLinkUrl(text(user?.url) || text(row.link)),
      avatar: resolveCommentAvatar(mail),
      ua,
      ip: text(row.ip),
      ...parseUserAgentSummary(ua),
      rawComment: raw,
      comment: renderCommentMarkdown(raw),
      status:
        row.status == null || row.status === 'approved'
          ? 'approved'
          : row.status === 'spam'
            ? 'spam'
            : 'waiting',
      sticky: [true, 1, '1', 'true'].includes(row.sticky),
      like: Number.isSafeInteger(like) && like > 0 ? like : 0,
      likedBy: [],
      isAdmin: false,
      createdAt,
      updatedAt: date(row.updatedAt ?? createdAt),
    });
    known.set(legacyId, { id, url, rid });
    for (const child of children.get(legacyId) || []) queue.push(child);
  }
  return { rows, skipped, invalid: records.length - skipped - rows.length };
}
