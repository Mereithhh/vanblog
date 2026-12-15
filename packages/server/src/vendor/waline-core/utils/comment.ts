import type { WalineComment, WalineContext, WalineUser } from '../types';
import { currentUser, isAdmin } from './auth';
import { createAvatarFormatter } from './avatar';
import type { CoreRuntime } from './runtime';

export const createCommentFormatter = (runtime: CoreRuntime) => {
  const { config, services } = runtime;
  const avatar = createAvatarFormatter(runtime);

  return async (
    source: WalineComment,
    ctx: WalineContext,
    users: WalineUser[] = [],
  ): Promise<Partial<WalineComment> & Record<string, unknown>> => {
    const admin = isAdmin(ctx);
    const { ua: uaText, ip, ...rest } = source;
    const result: Partial<WalineComment> & Record<string, unknown> = {
      ...rest,
      ip,
    };

    if (admin) result.ua = uaText;

    const author = users.find((item) => item.objectId === source.user_id);

    if (author) {
      result.nick = author.display_name;
      result.mail = author.email;
      result.link = author.url;
      result.type = author.type;
      result.label = author.label;
    }

    if (admin || !config.disableUserAgent) {
      const parsed = services.userAgent?.parse(uaText);

      if (parsed) {
        result.browser = `${parsed.browser?.name ?? ''}${(parsed.browser?.version ?? '')
          .split('.')
          .slice(0, 2)
          .join('.')}`;
        result.os = [parsed.os?.name, parsed.os?.version].filter(Boolean).join(' ');
      }
    } else {
      delete result.browser;
      delete result.os;
    }

    result.avatar = await avatar(author ?? source);
    if (currentUser(ctx)) result.orig = result.comment;
    if (!admin) delete result.mail;

    if ((admin || !config.disableRegion) && ip && services.region) {
      result.addr = await services.region.lookup(ip, admin ? 3 : 1);
    }

    if (services.markdown) {
      result.comment = await services.markdown.render(result.comment as string);
    }

    result.like = Number(result.like) || 0;
    if (typeof result.sticky === 'string') result.sticky = Boolean(Number(result.sticky));
    result.time = new Date(result.insertedAt as Date | string).getTime();
    if (!ctx.state.deprecated) delete result.insertedAt;
    delete result.createdAt;
    delete result.updatedAt;
    if (!admin) delete result.ip;

    return result;
  };
};
