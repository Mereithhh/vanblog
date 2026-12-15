import { BadRequestException } from '@nestjs/common';
import {
  createWalineCore,
  WalineComment,
  WalineError,
  WalineModel,
} from '../../vendor/waline-core';
import { CommentDocument } from '../../scheme/comment.schema';

const unsupported = async (): Promise<never> => {
  throw new Error('Unsupported Waline model operation');
};
const disabled = {
  select: unsupported,
  count: unsupported,
  add: unsupported,
  update: unsupported,
  delete: unsupported,
};
function models(comment: Partial<WalineModel<WalineComment>>) {
  return { Users: disabled, Counter: disabled, Comment: { ...disabled, ...comment } };
}

function project(row: CommentDocument): WalineComment {
  return {
    objectId: Number(row.id),
    insertedAt: row.createdAt,
    url: row.url,
    nick: row.nick,
    comment: row.comment,
    pid: row.pid || undefined,
    rid: row.rid || row.pid || undefined,
  };
}

// Only the approved snapshot for this URL is visible to Core, even for signed-in visitors.
export async function listThreads(
  rows: CommentDocument[],
  path: string,
  page: number,
  pageSize: number,
  sort: string,
) {
  const roots = rows.filter((row) => !row.rid && !row.pid);
  const core = createWalineCore({
    models: models({
      async count(where) {
        return 'rid' in where ? roots.length : rows.length;
      },
      async select(where, options) {
        if (Array.isArray(where.rid)) {
          const ids = new Set<number>(where.rid[1]);
          return rows.filter((row) => ids.has(row.rid || row.pid)).map(project);
        }
        const { order, offset, limit } = options;
        const direction = order[1].direction === 'asc' ? 1 : -1;
        // Preserve VanBlog's like sort (root likes, then newest).
        roots.sort(
          (a, b) =>
            Number(!!b.sticky) - Number(!!a.sticky) ||
            (order[1].field === 'popularity' ? (b.like || 0) - (a.like || 0) : 0) ||
            direction * (+new Date(a.createdAt) - +new Date(b.createdAt) || a.id - b.id),
        );
        return roots.slice(offset, offset + limit).map(project);
      },
    }),
  });
  const sortBy = sort === 'like_desc' || sort === 'insertedAt_asc' ? sort : 'insertedAt_desc';
  const result = await core.comment.list(
    { path, page, pageSize, sortBy },
    { headers: {}, state: {} },
  );
  return { ...result, rootCount: roots.length, totalPages: Math.max(1, result.totalPages) };
}

export async function saveComment(
  input: Pick<WalineComment, 'url' | 'comment' | 'nick' | 'mail' | 'link' | 'pid' | 'rid'>,
  options: {
    audit: boolean;
    spam: boolean;
    parent?: CommentDocument;
    duplicate: () => Promise<CommentDocument | null>;
    persist: (status: string) => Promise<CommentDocument>;
  },
) {
  let created: CommentDocument;
  const core = createWalineCore({
    config: { audit: options.audit },
    hooks: {
      preSave(data: WalineComment) {
        if (options.spam) data.status = 'spam';
      },
    },
    models: models({
      async select(where) {
        if (where.objectId && options.parent) return [project(options.parent)];
        if (typeof where.comment !== 'string') return unsupported();
        const duplicate = await options.duplicate();
        return duplicate ? [project(duplicate)] : [];
      },
      async add(data) {
        created = await options.persist(data.status);
        return project(created);
      },
    }),
  });
  try {
    await core.comment.create(input, { headers: {}, state: {} });
    return created;
  } catch (err) {
    if (err instanceof WalineError && err.code === 'DUPLICATE_CONTENT')
      throw new BadRequestException('这条评论已经发过了');
    throw err;
  }
}
