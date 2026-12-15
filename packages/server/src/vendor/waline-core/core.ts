import { createCommentHandler } from './handlers/comment';
import type { CreateWalineCoreOptions, HookName, WalineHook, WalineLogger } from './types';
import type { CoreRuntime } from './utils/runtime';

const noop = (): void => undefined;

export const createWalineCore = (options: CreateWalineCoreOptions) => {
  const services = Object.freeze({ ...options.services });
  const logger: WalineLogger = {
    debug: options.logger?.debug ?? noop,
    info: options.logger?.info ?? noop,
    warn: options.logger?.warn ?? noop,
    error: options.logger?.error ?? noop,
  };
  const hook = async (
    name: HookName,
    payload: unknown,
    extra: unknown,
    ctx: Parameters<WalineHook>[2],
  ): Promise<unknown> => {
    /* v8 ignore next -- Core handlers always provide a context; this protects custom handler integrations. */
    if (!ctx) return undefined;

    const configured = options.hooks?.[name];
    const hooks: WalineHook[] = configured
      ? Array.isArray(configured)
        ? configured
        : [configured]
      : [];

    for (const callback of hooks) {
      const result = await callback(payload, extra, ctx);
      if (result) return result;
    }

    return undefined;
  };
  const runtime: CoreRuntime = {
    models: options.models,
    config: Object.freeze({ ...options.config }),
    services,
    logger,
    now: () => services.clock?.now() ?? new Date(),
    random: () => services.random?.value() ?? Math.random(),
    hook,
  };

  return Object.freeze({
    comment: Object.freeze(createCommentHandler(runtime)),
  });
};

export type WalineCore = ReturnType<typeof createWalineCore>;
