import { badRequest, forbidden, unauthorized, WalineError } from '../error';
import type { GroupedCount, WalineComment, WalineContext, WalineUser, Where } from '../types';
import { currentUser, isAdmin, requireAdmin, requireUser } from '../utils/auth';
import { createCommentFormatter } from '../utils/comment';
import type { CoreRuntime } from '../utils/runtime';
import {
  levelFor,
  positiveInt,
  requiredString,
  optionalString,
  stringList,
  requiredRecord,
} from '../utils/validation';

const optionalReplyId = (value: unknown, field: 'pid' | 'rid'): string | number | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value;

  return badRequest({ field, rule: 'stringOrPositiveInteger' });
};

export const createCommentHandler = (runtime: CoreRuntime) => {
  const { config, hook, logger, models, now, random, services } = runtime;
  const formatComment = createCommentFormatter(runtime);

  return {
    async issuePow() {
      if (!services.pow) return forbidden();
      return services.pow.issue();
    },

    async list(
      input: {
        path: string;
        page?: number;
        pageSize?: number;
        sortBy?: 'insertedAt_desc' | 'insertedAt_asc' | 'like_desc';
      },
      ctx: WalineContext,
    ) {
      const path = requiredString(input.path, 'path');
      const page = positiveInt(input.page, 1);
      const pageSize = positiveInt(input.pageSize, 10, 100);
      const sortBy = input.sortBy ?? 'insertedAt_desc';

      if (!['insertedAt_desc', 'insertedAt_asc', 'like_desc'].includes(sortBy)) {
        badRequest({ field: 'sortBy' });
      }

      const [sortField, direction] = sortBy.split('_') as ['insertedAt' | 'like', 'asc' | 'desc'];
      const where: Where<WalineComment> = { url: path };
      const current = currentUser(ctx);

      if (!current) where.status = ['NOT IN', ['waiting', 'spam']];
      else if (!isAdmin(ctx)) {
        where._complex = {
          _logic: 'or',
          status: ['NOT IN', ['waiting', 'spam']],
          user_id: current.objectId,
        };
      }

      const rootWhere = { ...where, rid: undefined };
      const [total, roots, rootCount] = await Promise.all([
        models.Comment.count(where) as Promise<number>,
        models.Comment.select(rootWhere, {
          limit: pageSize,
          offset: Math.max((page - 1) * pageSize, 0),
          order: [
            { field: 'sticky', direction: 'desc', nulls: 'last' },
            { field: sortField === 'like' ? 'popularity' : sortField, direction, nulls: 'last' },
            { field: 'objectId', direction },
          ],
        }),
        models.Comment.count(rootWhere) as Promise<number>,
      ]);
      const rootIds = roots.map(({ objectId }) => objectId);
      const children = rootIds.length
        ? await models.Comment.select({ ...where, rid: ['IN', rootIds] })
        : [];
      const ids = [
        ...new Set(
          [...roots, ...children]
            .map(({ user_id }) => user_id)
            .filter((id): id is string => Boolean(id)),
        ),
      ];
      const users = ids.length ? await models.Users.select({ objectId: ['IN', ids] }) : [];
      const comments = [...roots, ...children];

      if (Array.isArray(config.levels)) {
        const mails = [...new Set(comments.map(({ mail }) => mail).filter(Boolean))] as string[];
        const countWhere: Where<WalineComment> = { status: ['NOT IN', ['waiting', 'spam']] };

        if (ids.length || mails.length) {
          countWhere._complex = { _logic: 'or' };
          if (ids.length) countWhere._complex.user_id = ['IN', ids];
          if (mails.length) countWhere._complex.mail = ['IN', mails];
        }

        const counts = (await models.Comment.count(countWhere, {
          group: ['user_id', 'mail'],
        })) as GroupedCount[];

        for (const comment of comments) {
          const count = counts.find((item) =>
            comment.user_id ? item.user_id === comment.user_id : item.mail === comment.mail,
          )?.count;
          comment.level = levelFor(config.levels, count ?? 0);
        }
      }

      const data = await Promise.all(
        roots.map(async (root) => {
          const item = await formatComment(root, ctx, users);
          const formattedChildren = await Promise.all(
            children
              .filter(({ rid }) => rid === root.objectId)
              .map((child) => formatComment(child, ctx, users)),
          );
          item.children = formattedChildren;
          const map = new Map([
            [item.objectId, item],
            ...formattedChildren.map((child) => [child.objectId, child] as const),
          ]);

          for (const child of formattedChildren) {
            const parent = child.pid === undefined ? undefined : map.get(child.pid);
            if (parent) {
              child.reply_user = {
                nick: parent.nick,
                link: parent.link,
                avatar: parent.avatar,
              };
            }
          }

          return item;
        }),
      );

      return {
        page,
        totalPages: Math.ceil(rootCount / pageSize),
        pageSize,
        count: total,
        data,
      };
    },

    async listRecent(input: { count?: number }, ctx: WalineContext) {
      const count = positiveInt(input.count, 10, 50);
      const current = currentUser(ctx);
      const where: Where<WalineComment> = current
        ? {
            _complex: {
              _logic: 'or',
              status: ['NOT IN', ['waiting', 'spam']],
              user_id: current.objectId,
            },
          }
        : { status: ['NOT IN', ['waiting', 'spam']] };
      const rows = await models.Comment.select(where, {
        desc: 'insertedAt',
        limit: count,
      });
      const ids = [
        ...new Set(rows.map(({ user_id }) => user_id).filter((id): id is string => Boolean(id))),
      ];
      const users = ids.length ? await models.Users.select({ objectId: ['IN', ids] }) : [];

      return Promise.all(rows.map((item) => formatComment(item, ctx, users)));
    },

    async listForAdmin(
      input: {
        page?: number;
        pageSize?: number;
        owner?: string;
        status?: string;
        keyword?: string;
      },
      ctx: WalineContext,
    ) {
      const current = requireAdmin(ctx);
      const page = positiveInt(input.page, 1);
      const pageSize = positiveInt(input.pageSize, 10, 100);
      const where: Where<WalineComment> = {};

      optionalString(input.owner, 'owner');
      optionalString(input.status, 'status');
      optionalString(input.keyword, 'keyword');
      if (input.owner === 'mine') where.mail = current.email;
      if (input.status) {
        where.status = input.status === 'approved' ? ['NOT IN', ['waiting', 'spam']] : input.status;
      }
      if (input.keyword) where.comment = ['LIKE', `%${input.keyword}%`];

      const [count, spamCount, waitingCount, rows] = await Promise.all([
        models.Comment.count(where) as Promise<number>,
        models.Comment.count({ status: 'spam' }) as Promise<number>,
        models.Comment.count({ status: 'waiting' }) as Promise<number>,
        models.Comment.select(where, {
          desc: 'insertedAt',
          limit: pageSize,
          offset: Math.max((page - 1) * pageSize, 0),
        }),
      ]);

      return {
        page,
        totalPages: Math.ceil(count / pageSize),
        pageSize,
        spamCount,
        waitingCount,
        data: await Promise.all(rows.map((item) => formatComment(item, ctx))),
      };
    },

    async count(input: { url?: string | string[] }, ctx: WalineContext) {
      const urls = stringList(input.url, 'url');
      const where: Where<WalineComment> = urls.length ? { url: ['IN', urls] } : {};
      const current = currentUser(ctx);

      if (current) {
        where._complex = {
          _logic: 'or',
          status: ['NOT IN', ['waiting', 'spam']],
          user_id: current.objectId,
        };
      } else {
        where.status = ['NOT IN', ['waiting', 'spam']];
      }

      if (urls.length === 1) {
        const count = (await models.Comment.count(where)) as number;
        return ctx.state.deprecated ? count : [count];
      }
      if (urls.length > 1) {
        const counts = (await models.Comment.count(where, {
          group: ['url'],
        })) as GroupedCount[];
        const map = new Map(counts.map((item) => [item.url, item.count]));

        return urls.map((url) => map.get(url) ?? 0);
      }

      return models.Comment.count(where);
    },

    async create(
      input: Partial<WalineComment> & {
        comment: string;
        url: string;
        at?: string;
        pow?: unknown;
        captcha?: unknown;
      },
      ctx: WalineContext,
    ) {
      const rawComment = requiredString(input.comment, 'comment');
      const url = requiredString(input.url, 'url');
      for (const field of ['link', 'mail', 'nick', 'ua', 'at'] as const) {
        if (input[field] !== undefined && typeof input[field] !== 'string') {
          badRequest({ field, rule: 'string' });
        }
      }
      const pid = optionalReplyId(input.pid, 'pid');
      const rid = optionalReplyId(input.rid, 'rid');
      const current = currentUser(ctx);

      if (!current && config.forceLogin) unauthorized();
      // A signed-in client skips PoW. Ask it to sign in again if its session has expired.
      if (!current && services.pow && ctx.headers.authorization?.startsWith('Bearer ')) {
        unauthorized();
      }
      const proof = input.pow;
      if (!current && services.pow && !(await services.pow.consume(proof))) {
        logger.error(proof === undefined ? 'Missing PoW' : 'Invalid or expired PoW');
        forbidden();
      }
      if (!current && services.captcha && !(await services.captcha.verify(input.captcha, ctx))) {
        forbidden();
      }

      const data: Partial<WalineComment> = {
        comment: rawComment,
        link: input.link,
        mail: input.mail,
        nick: input.nick,
        pid,
        rid,
        ua: input.ua,
        url,
        ip: ctx.ip,
        insertedAt: now(),
        user_id: current?.objectId,
      };

      if (data.pid && ctx.state.deprecated) {
        data.comment = `[@${input.at ?? ''}](#${data.pid}): ${data.comment}`;
      }

      if (isAdmin(ctx)) {
        data.status = 'approved';
      } else {
        if (ctx.ip && config.disallowIPList?.includes(ctx.ip)) forbidden();

        const duplicate = await models.Comment.select({
          url,
          mail: data.mail,
          nick: data.nick,
          link: data.link,
          comment: data.comment,
        });

        if (duplicate.length) {
          throw new WalineError('DUPLICATE_CONTENT', 400, 'Duplicate Content');
        }

        if (ctx.ip) {
          const recent = await models.Comment.select({
            ip: ctx.ip,
            insertedAt: ['>', new Date(now().getTime() - (config.ipQps ?? 60) * 1000)],
          });
          if (recent.length) {
            throw new WalineError('COMMENT_TOO_FAST', 400, 'Comment too fast!');
          }
        }

        data.status = config.audit ? 'waiting' : 'approved';
        if (data.status === 'approved' && services.spam && (await services.spam.check(data, ctx))) {
          data.status = 'spam';
        }
        if (
          data.status !== 'spam' &&
          config.forbiddenWords?.length &&
          new RegExp(`(${config.forbiddenWords.join('|')})`, 'iu').test(rawComment)
        ) {
          data.status = 'spam';
        }
      }

      const rejected = await hook('preSave', data, undefined, ctx);
      if (rejected) {
        throw new WalineError('HOOK_REJECTED', 400, undefined, rejected);
      }

      const saved = await models.Comment.add(data);
      let parent: WalineComment | undefined, parentUser: WalineUser | undefined;
      if (data.pid) {
        [parent] = await models.Comment.select({ objectId: data.pid });
        if (parent?.user_id) {
          [parentUser] = await models.Users.select({ objectId: parent.user_id });
        }
      }

      await services.webhook?.emit('new_comment', {
        comment: { ...saved, rawComment },
        reply: parent,
      });

      const cmtReturn = await formatComment(saved, ctx, current ? [current] : []);
      const parentReturn = parent
        ? await formatComment(parent, ctx, parentUser ? [parentUser] : [])
        : undefined;

      if (data.status !== 'spam' && services.notification) {
        await services.notification.send(
          { ...cmtReturn, mail: saved.mail, rawComment },
          parentReturn && parent ? { ...parentReturn, mail: parent.mail } : undefined,
        );
      }
      await hook('postSave', saved, parent, ctx);
      logger.debug('Comment added', saved.objectId);

      return formatComment(saved, ctx, current ? [current] : []);
    },

    async update(
      input: {
        objectId: string;
        data: Omit<Partial<WalineComment>, 'like'> & { like?: boolean | number };
      },
      ctx: WalineContext,
    ) {
      const id = requiredString(input.objectId, 'objectId');
      requiredRecord(input.data, 'data');
      if (input.data.comment !== undefined) requiredString(input.data.comment, 'comment');
      if (
        input.data.like !== undefined &&
        typeof input.data.like !== 'boolean' &&
        !(typeof input.data.like === 'number' && Number.isFinite(input.data.like))
      ) {
        badRequest({ field: 'like' });
      }
      const [old] = await models.Comment.select({ objectId: id });

      if (!old) return;
      const isLikeOnly =
        typeof input.data.like === 'boolean' && Object.keys(input.data).length === 1;
      const current = currentUser(ctx);

      // Match public list visibility, including legacy comments without a status.
      if (
        isLikeOnly &&
        ['waiting', 'spam'].includes(old.status ?? '') &&
        !isAdmin(ctx) &&
        (!current || old.user_id !== current.objectId)
      ) {
        forbidden();
      }

      if (!isLikeOnly) {
        const user = current ?? requireUser(ctx);
        if (!isAdmin(ctx) && old.user_id !== user.objectId) forbidden();
      }

      // Only copy the fields that were actually sent. A like-only request has no
      // `comment`, and passing `comment: undefined` through to storage makes the
      // returned row lose its text, so formatComment's markdown render throws.
      const data = (
        isAdmin(ctx)
          ? { ...input.data }
          : Object.fromEntries(
              (['comment', 'like'] as const)
                .filter((key) => input.data[key] !== undefined)
                .map((key) => [key, input.data[key]]),
            )
      ) as Partial<WalineComment>;

      let likeDelta: number | undefined;
      if (typeof input.data.like === 'boolean') {
        likeDelta = input.data.like ? Math.ceil(random() * (config.likeIncMax ?? 1)) : -1;
        data.like = Math.max((Number(old.like) || 0) + likeDelta, 0);
      }

      const rejected = await hook('preUpdate', { ...data, objectId: id }, undefined, ctx);
      if (rejected) {
        throw new WalineError('HOOK_REJECTED', 400, undefined, rejected);
      }

      const atomicDelta = isLikeOnly && models.Comment.adjustLike ? likeDelta : undefined;
      const [updated] =
        atomicDelta === undefined
          ? await models.Comment.update(data, { objectId: id })
          : [await models.Comment.adjustLike?.(id, atomicDelta)];
      if (!updated) return;

      if (
        old.status === 'waiting' &&
        data.status === 'approved' &&
        old.pid &&
        services.notification
      ) {
        const [parent] = await models.Comment.select({ objectId: old.pid });
        if (parent) await services.notification.send(updated, parent, true);
      }

      if (atomicDelta !== undefined) data.like = updated.like;
      await hook('postUpdate', data, undefined, ctx);

      return formatComment(updated, ctx);
    },

    async remove(input: { objectId: string }, ctx: WalineContext) {
      const id = requiredString(input.objectId, 'objectId');
      const current = requireUser(ctx);

      if (!isAdmin(ctx)) {
        const owned = await models.Comment.select({
          objectId: id,
          user_id: current.objectId,
        });
        if (!owned.length) forbidden();
      }

      const rejected = await hook('preDelete', id, undefined, ctx);
      if (rejected) {
        throw new WalineError('HOOK_REJECTED', 400, undefined, rejected);
      }

      await models.Comment.delete({
        _complex: { _logic: 'or', objectId: id, pid: id, rid: id },
      });
      await hook('postDelete', id, undefined, ctx);
    },
  };
};
