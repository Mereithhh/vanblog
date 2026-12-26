import { sha256 } from 'js-sha256';
import { buildAuditSearchUrl } from './utils';

export function encryptPwd(username: string, password: string): string {
  const u = username.toLowerCase();
  return sha256(u + sha256(sha256(sha256(sha256(password))) + sha256(u)));
}

export function getToken(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem('token') || '';
}

export function setToken(token: string) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem('token', token);
  } else {
    window.localStorage.removeItem('token');
  }
}

export interface ApiResult<T = any> {
  statusCode: number;
  data?: T;
  message?: string;
}

export async function apiFetch<T = any>(
  url: string,
  options: {
    method?: string;
    body?: any;
    rawBody?: BodyInit;
    headers?: Record<string, string>;
    skipAuthRedirect?: boolean;
  } = {},
): Promise<ApiResult<T>> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(token ? { token } : {}),
    ...(options.headers || {}),
  };
  let body: BodyInit | undefined = options.rawBody;
  if (options.body !== undefined && options.rawBody === undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body,
    cache: 'no-store',
  });

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    json = { statusCode: res.status, message: res.statusText };
  }

  const statusCode = json?.statusCode ?? res.status;
  if (statusCode === 233 && !options.skipAuthRedirect && typeof window !== 'undefined') {
    if (!window.location.pathname.endsWith('/init')) {
      window.location.assign('/admin/init');
    }
  }
  if ((res.status === 401 || statusCode === 401) && !options.skipAuthRedirect) {
    if (
      typeof window !== 'undefined' &&
      !window.location.pathname.includes('/user/login') &&
      !window.location.pathname.includes('/user/restore') &&
      !window.location.pathname.includes('/init')
    ) {
      setToken('');
      window.location.assign('/admin/user/login');
    }
  }

  return {
    statusCode,
    data: json?.data,
    message: json?.message,
  };
}

export const api = {
  // Meta & Auth & Init
  fetchAllMeta: (skipAuthRedirect = false) => apiFetch('/api/admin/meta', { skipAuthRedirect }),
  login: (username: string, password: string) =>
    apiFetch('/api/admin/auth/login', {
      method: 'POST',
      body: { username, password: encryptPwd(username, password) },
      skipAuthRedirect: true,
    }),
  loginTwoFactor: (challengeToken: string, code: string) =>
    apiFetch('/api/admin/auth/login/2fa', {
      method: 'POST',
      body: { challengeToken, code },
      skipAuthRedirect: true,
    }),
  getTwoFactorStatus: () => apiFetch('/api/admin/auth/2fa/status'),
  setupTwoFactor: () => apiFetch('/api/admin/auth/2fa/setup', { method: 'POST' }),
  verifyTwoFactorSetup: (code: string) =>
    apiFetch('/api/admin/auth/2fa/verify', { method: 'POST', body: { code } }),
  disableTwoFactor: (username: string, password: string, code: string) =>
    apiFetch('/api/admin/auth/2fa/disable', {
      method: 'POST',
      body: { password: encryptPwd(username, password), code },
    }),
  regenerateRecoveryCodes: (username: string, password: string, code: string) =>
    apiFetch('/api/admin/auth/2fa/recovery-codes', {
      method: 'POST',
      body: { password: encryptPwd(username, password), code },
    }),
  getPasskeyLoginOptions: (username?: string) =>
    apiFetch('/api/admin/auth/passkey/login/options', {
      method: 'POST',
      body: username ? { username } : {},
      skipAuthRedirect: true,
    }),
  verifyPasskeyLogin: (body: any) =>
    apiFetch('/api/admin/auth/passkey/login/verify', {
      method: 'POST',
      body,
      skipAuthRedirect: true,
    }),
  listPasskeys: () => apiFetch('/api/admin/auth/passkey'),
  getPasskeyRegisterOptions: () =>
    apiFetch('/api/admin/auth/passkey/register/options', { method: 'POST' }),
  verifyPasskeyRegistration: (body: any) =>
    apiFetch('/api/admin/auth/passkey/register/verify', { method: 'POST', body }),
  renamePasskey: (credentialId: string, name: string) =>
    apiFetch(`/api/admin/auth/passkey/${encodeURIComponent(credentialId)}`, {
      method: 'PATCH',
      body: { name },
    }),
  deletePasskey: (credentialId: string) =>
    apiFetch(`/api/admin/auth/passkey/${encodeURIComponent(credentialId)}`, {
      method: 'DELETE',
    }),
  logout: () => apiFetch('/api/admin/auth/logout', { method: 'POST', skipAuthRedirect: true }),
  restore: (data: { name: string; password: string; key: string }) =>
    apiFetch('/api/admin/auth/restore', {
      method: 'POST',
      body: { ...data, password: encryptPwd(data.name, data.password) },
      skipAuthRedirect: true,
    }),
  updateUser: (body: any) =>
    apiFetch('/api/admin/auth', {
      method: 'PUT',
      body:
        body?.name && body?.password
          ? { ...body, password: encryptPwd(body.name, body.password) }
          : body,
    }),
  initSystem: (body: any) =>
    apiFetch('/api/admin/init', {
      method: 'POST',
      body:
        body?.user?.username && body?.user?.password
          ? {
              ...body,
              user: {
                ...body.user,
                password: encryptPwd(body.user.username, body.user.password),
              },
            }
          : body,
      skipAuthRedirect: true,
    }),

  // Analysis / Dashboard
  getWelcomeData: (tab: 'overview' | 'viewer' | 'article', num = 14) =>
    apiFetch(
      `/api/admin/analysis?tab=${tab}&viewerDataNum=${num}&overviewDataNum=${num}&articleTabDataNum=${num}`,
    ),

  // Articles
  getArticles: (params: Record<string, any> = {}) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
    }
    sp.set('toListView', 'true');
    return apiFetch(`/api/admin/article?${sp.toString()}`);
  },
  getArticleById: (id: number | string) => apiFetch(`/api/admin/article/${id}`),
  createArticle: (body: any) => apiFetch('/api/admin/article', { method: 'POST', body }),
  updateArticle: (id: number | string, body: any) =>
    apiFetch(`/api/admin/article/${id}`, { method: 'PUT', body }),
  deleteArticle: (id: number | string) =>
    apiFetch(`/api/admin/article/${id}`, { method: 'DELETE' }),
  exportMarkdownZip: async () => {
    const res = await fetch('/api/admin/article/export/markdown-zip?images=1', {
      headers: { token: getToken() },
    });
    if (!res.ok) throw new Error('Export failed');
    return res.blob();
  },

  // Drafts
  getDrafts: (params: Record<string, any> = {}) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
    }
    sp.set('toListView', 'true');
    return apiFetch(`/api/admin/draft?${sp.toString()}`);
  },
  getDraftById: (id: number | string) => apiFetch(`/api/admin/draft/${id}`),
  createDraft: (body: any) => apiFetch('/api/admin/draft', { method: 'POST', body }),
  updateDraft: (id: number | string, body: any) =>
    apiFetch(`/api/admin/draft/${id}`, { method: 'PUT', body }),
  deleteDraft: (id: number | string) => apiFetch(`/api/admin/draft/${id}`, { method: 'DELETE' }),
  publishDraft: (id: number | string, body: any = {}) =>
    apiFetch(`/api/admin/draft/publish?id=${id}`, { method: 'POST', body }),

  // About
  getAbout: () => apiFetch('/api/admin/meta/about'),
  updateAbout: (body: { content: string }) =>
    apiFetch('/api/admin/meta/about', { method: 'PUT', body }),

  // Revisions
  listRevisions: (targetType: 'article' | 'draft', targetId: number | string) =>
    apiFetch(`/api/admin/revision?targetType=${targetType}&targetId=${targetId}`),
  createRevision: (body: any) => apiFetch('/api/admin/revision', { method: 'POST', body }),
  restoreRevision: (id: number | string) =>
    apiFetch(`/api/admin/revision/${id}/restore`, { method: 'POST' }),

  // AI Polish & Settings
  communityEdit: (action: string, content: string, article?: string) =>
    apiFetch<{ result?: string; remaining?: number; code?: string; trace?: string }>('/api/admin/ai/community', {
      method: 'POST', body: { action, content, consent: true, ...(article ? { archiveConsent: true, article } : {}) },
    }),
  writingStatus: () =>
    apiFetch<{ community?: boolean; customGateway?: string; communityBlocked?: 'origin'; isDemo: boolean; editing: boolean; writing: boolean; metadata: boolean }>(
      '/api/admin/ai/writing-status',
    ),
  getAiSetting: () => apiFetch('/api/admin/ai/setting'),
  updateAiSetting: (body: any) => apiFetch('/api/admin/ai/setting', { method: 'PUT', body }),
  listAiModels: (body: any) => apiFetch('/api/admin/ai/models', { method: 'POST', body }),
  testAiConnection: (body: any = {}) => apiFetch('/api/admin/ai/test', { method: 'POST', body }),
  testExternalMcp: (body: any) => apiFetch('/api/admin/ai/mcp/test', { method: 'POST', body }),

  // OTA Hot-Update
  getOtaStatus: () => apiFetch('/api/admin/ota/status'),
  updateOtaSettings: (body: any) => apiFetch('/api/admin/ota/settings', { method: 'PUT', body }),
  checkOtaUpdate: (body: any = {}) => apiFetch('/api/admin/ota/check', { method: 'POST', body }),
  applyOtaUpdate: (body: any = {}) => apiFetch('/api/admin/ota/apply', { method: 'POST', body }),
  rollbackOtaUpdate: (body: any = {}) =>
    apiFetch('/api/admin/ota/rollback', { method: 'POST', body }),
  polishWithAi: (body: {
    action: string;
    content: string;
    title?: string;
    instruction?: string;
    targetType?: string;
    targetId?: number | string;
  }) => apiFetch('/api/admin/ai/polish', { method: 'POST', body }),

  // Comments
  getComments: (params: Record<string, any> = {}) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
    }
    return apiFetch(`/api/admin/comment?${sp.toString()}`);
  },
  updateComment: (id: number | string, body: any) =>
    apiFetch(`/api/admin/comment/${id}`, { method: 'PUT', body }),
  replyComment: (id: number | string, comment: string) =>
    apiFetch(`/api/admin/comment/${id}/reply`, { method: 'POST', body: { comment } }),
  deleteComment: (id: number | string) =>
    apiFetch(`/api/admin/comment/${id}`, { method: 'DELETE' }),
  importWaline: (payload: unknown, dryRun: boolean) =>
    apiFetch('/api/admin/comment/import-waline', { method: 'POST', body: { payload, dryRun } }),
  migrateWaline: () => apiFetch('/api/admin/comment/migrate-waline', { method: 'POST' }),

  // Images / Media
  getImgs: (page = 1, pageSize = 24, keyword = '') => {
    const q = keyword ? `&keyword=${encodeURIComponent(keyword)}` : '';
    return apiFetch(`/api/admin/img?page=${page}&pageSize=${pageSize}${q}`);
  },
  uploadAttachment: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiFetch('/api/admin/attachments', { method: 'POST', rawBody: fd });
  },
  uploadImg: async (file: File, withWaterMark = false) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(
      `/api/admin/img/upload?withWaterMark=${withWaterMark ? 'true' : 'false'}`,
      {
        method: 'POST',
        headers: { token: getToken() },
        body: fd,
      },
    );
    return res.json();
  },
  deleteImgBySign: (sign: string) =>
    apiFetch(`/api/admin/img/${encodeURIComponent(sign)}`, { method: 'DELETE' }),
  scanUnusedImgs: () => apiFetch('/api/admin/img/unused'),
  cleanupUnusedImgs: () => apiFetch('/api/admin/img/unused/cleanup', { method: 'POST' }),
  testS3: (body: any) => apiFetch('/api/admin/img/test-s3', { method: 'POST', body }),
  transferRemoteImages: (body: { content?: string; markdown?: string }) =>
    apiFetch('/api/admin/img/transfer-remote', { method: 'POST', body }),
  getStaticSetting: () => apiFetch('/api/admin/setting/static'),
  updateStaticSetting: (body: any) =>
    apiFetch('/api/admin/setting/static', { method: 'PUT', body }),

  // Themes & Plugins
  listThemes: () => apiFetch('/api/admin/theme'),
  activateTheme: (themeId: string) =>
    apiFetch(`/api/admin/theme/${encodeURIComponent(themeId)}/activate`, { method: 'POST' }),
  updateTheme: (themeId: string, body: any) =>
    apiFetch(`/api/admin/theme/${encodeURIComponent(themeId)}`, { method: 'PUT', body }),
  createTheme: (body: any) => apiFetch('/api/admin/theme', { method: 'POST', body }),
  importThemePackage: (body: { url?: string; package?: any; overwrite?: boolean }) =>
    apiFetch('/api/admin/theme/import', { method: 'POST', body }),
  exportThemePackage: (themeId: string) =>
    apiFetch(`/api/admin/theme/${encodeURIComponent(themeId)}/export`),
  deleteTheme: (themeId: string) =>
    apiFetch(`/api/admin/theme/${encodeURIComponent(themeId)}`, { method: 'DELETE' }),

  // Headless CMS & Hexo Bridge
  getCmsSetting: () => apiFetch('/api/admin/cms/setting'),
  updateCmsSetting: (body: any) => apiFetch('/api/admin/cms/setting', { method: 'PUT', body }),
  testCmsWebhook: () => apiFetch('/api/admin/cms/webhook/test', { method: 'POST' }),

  listPlugins: () => apiFetch('/api/admin/plugin'),
  testWebhookPlugin: () =>
    apiFetch('/api/admin/plugin/vanblog-webhook-notifier/test', { method: 'POST' }),
  updatePlugin: (pluginId: string, body: any) =>
    apiFetch(`/api/admin/plugin/${encodeURIComponent(pluginId)}`, { method: 'PUT', body }),
  installPlugin: (body: any) => apiFetch('/api/admin/plugin', { method: 'POST', body }),
  deletePlugin: (pluginId: string) =>
    apiFetch(`/api/admin/plugin/${encodeURIComponent(pluginId)}`, { method: 'DELETE' }),

  // Categories, Tags, Links, Socials, Donations, Menus
  getCategories: (detail = true) =>
    apiFetch(`/api/admin/category/all?detail=${detail ? 'true' : 'false'}`),
  createCategory: (body: any) => apiFetch('/api/admin/category/', { method: 'POST', body }),
  updateCategory: (name: string, body: any) =>
    apiFetch(`/api/admin/category/${encodeURIComponent(name)}`, { method: 'PUT', body }),
  reorderCategories: (names: string[]) =>
    apiFetch('/api/admin/category/all/order', { method: 'PUT', body: { names } }),
  deleteCategory: (name: string) =>
    apiFetch(`/api/admin/category/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  getTags: () => apiFetch('/api/admin/tag/all'),
  updateTag: (name: string, value: string) =>
    apiFetch(`/api/admin/tag/${encodeURIComponent(name)}?value=${encodeURIComponent(value)}`, {
      method: 'PUT',
    }),
  deleteTag: (name: string) =>
    apiFetch(`/api/admin/tag/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  getLinks: () => apiFetch('/api/admin/meta/link'),
  createLink: (body: any) => apiFetch('/api/admin/meta/link', { method: 'POST', body }),
  updateLink: (body: any) => apiFetch('/api/admin/meta/link', { method: 'PUT', body }),
  deleteLink: (name: string) =>
    apiFetch(`/api/admin/meta/link?name=${encodeURIComponent(name)}`, { method: 'DELETE' }),

  getSocials: () => apiFetch('/api/admin/meta/social'),
  updateSocial: (body: any) => apiFetch('/api/admin/meta/social', { method: 'PUT', body }),
  deleteSocial: (name: string) =>
    apiFetch(`/api/admin/meta/social/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  getDonates: () => apiFetch('/api/admin/meta/reward'),
  createDonate: (body: any) => apiFetch('/api/admin/meta/reward', { method: 'POST', body }),
  deleteDonate: (name: string) =>
    apiFetch(`/api/admin/meta/reward/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  getMenu: () => apiFetch('/api/admin/meta/menu'),
  updateMenu: (body: any) => apiFetch('/api/admin/meta/menu', { method: 'PUT', body }),

  // Settings
  getSiteInfo: () => apiFetch('/api/admin/meta/site'),
  updateSiteInfo: (body: any) => apiFetch('/api/admin/meta/site', { method: 'PUT', body }),
  getLayoutConfig: () => apiFetch('/api/admin/setting/layout'),
  updateLayoutConfig: (body: any) => apiFetch('/api/admin/setting/layout', { method: 'PUT', body }),
  getWalineConfig: () => apiFetch('/api/admin/setting/waline'),
  testCommentNotification: (channel: 'smtp' | 'webhook') =>
    apiFetch('/api/admin/comment/setting/test', { method: 'POST', body: { channel } }),
  updateWalineConfig: (body: any) => apiFetch('/api/admin/setting/waline', { method: 'PUT', body }),
  getISRConfig: () => apiFetch('/api/admin/isr'),
  updateISRConfig: (body: any) => apiFetch('/api/admin/isr', { method: 'PUT', body }),
  activeISR: () => apiFetch('/api/admin/isr', { method: 'POST' }),
  getHttpsConfig: () => apiFetch('/api/admin/caddy/https'),
  setHttpsConfig: (body: any) => apiFetch('/api/admin/caddy/https', { method: 'PUT', body }),

  // Collaborators & Tokens
  getCollaborators: () => apiFetch('/api/admin/collaborator'),
  createCollaborator: (body: any) =>
    apiFetch('/api/admin/collaborator', {
      method: 'POST',
      body:
        body?.name && body?.password
          ? { ...body, password: encryptPwd(body.name, body.password) }
          : body,
    }),
  updateCollaborator: (body: any) =>
    apiFetch('/api/admin/collaborator', {
      method: 'PUT',
      body:
        body?.name && body?.password
          ? { ...body, password: encryptPwd(body.name, body.password) }
          : body,
    }),
  deleteCollaborator: (id: number | string) =>
    apiFetch(`/api/admin/collaborator/${id}`, { method: 'DELETE' }),

  getTokens: () => apiFetch('/api/admin/token'),
  createToken: (body: { name: string }) => apiFetch('/api/admin/token', { method: 'POST', body }),
  deleteToken: (id: number | string) => apiFetch(`/api/admin/token/${id}`, { method: 'DELETE' }),

  // Templates, Custom Pages, Pipelines, Logs, Backup
  listTemplates: () => apiFetch('/api/admin/template'),
  createTemplate: (body: any) => apiFetch('/api/admin/template', { method: 'POST', body }),
  updateTemplate: (id: number | string, body: any) =>
    apiFetch(`/api/admin/template/${id}`, { method: 'PUT', body }),
  deleteTemplate: (id: number | string) =>
    apiFetch(`/api/admin/template/${id}`, { method: 'DELETE' }),

  getCustomPages: () => apiFetch('/api/admin/customPage/all'),
  getCustomPageByPath: (p: string) =>
    apiFetch(`/api/admin/customPage?path=${encodeURIComponent(p)}`),
  createCustomPage: (body: any) => apiFetch('/api/admin/customPage', { method: 'POST', body }),
  updateCustomPage: (body: any) => apiFetch('/api/admin/customPage', { method: 'PUT', body }),
  deleteCustomPage: (p: string) =>
    apiFetch(`/api/admin/customPage?path=${encodeURIComponent(p)}`, { method: 'DELETE' }),

  getPipelines: () => apiFetch('/api/admin/pipeline'),
  getPipelineById: (id: number | string) => apiFetch(`/api/admin/pipeline/${id}`),
  createPipeline: (body: any) => apiFetch('/api/admin/pipeline', { method: 'POST', body }),
  updatePipeline: (id: number | string, body: any) =>
    apiFetch(`/api/admin/pipeline/${id}`, { method: 'PUT', body }),
  deletePipeline: (id: number | string) =>
    apiFetch(`/api/admin/pipeline/${id}`, { method: 'DELETE' }),
  triggerPipeline: (id: number | string, input: any = {}) =>
    apiFetch(`/api/admin/pipeline/trigger/${id}`, { method: 'POST', body: input }),

  getLog: (type: string, page = 1, pageSize = 20) =>
    apiFetch(buildAuditSearchUrl(type, page, pageSize)),

  exportBackup: async () => {
    const res = await fetch('/api/admin/backup/export', { headers: { token: getToken() } });
    if (!res.ok) throw new Error('Backup export failed');
    return res.blob();
  },
  importBackup: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/backup/import', {
      method: 'POST',
      headers: { token: getToken() },
      body: fd,
    });
    return res.json();
  },
};
