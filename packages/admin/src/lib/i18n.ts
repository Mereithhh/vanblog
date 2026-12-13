import { useEffect, useState } from 'react';

export type AdminLocale = 'zh-CN' | 'en' | 'zh-TW';

export const ADMIN_LOCALE_KEY = 'vanblog_admin_locale';
export const ADMIN_LOCALE_EVENT = 'vanblog:admin-locale-change';

export const ADMIN_LOCALES: { code: AdminLocale; shortLabel: string; label: string }[] = [
  { code: 'zh-CN', shortLabel: '简', label: '简体中文' },
  { code: 'en', shortLabel: 'EN', label: 'English' },
  { code: 'zh-TW', shortLabel: '繁', label: '繁體中文' },
];

export function resolveAdminLocale(raw?: string | null): AdminLocale {
  if (!raw) return 'zh-CN';
  const norm = String(raw).trim().toLowerCase();
  if (norm === 'en' || norm.startsWith('en-') || norm.startsWith('en_')) return 'en';
  if (norm === 'zh-tw' || norm === 'zh_tw' || norm === 'zh-hk' || norm === 'zh-hant') {
    return 'zh-TW';
  }
  return 'zh-CN';
}

export function getAdminLocale(): AdminLocale {
  if (typeof window === 'undefined') return 'zh-CN';
  try {
    return resolveAdminLocale(window.localStorage.getItem(ADMIN_LOCALE_KEY));
  } catch {
    return 'zh-CN';
  }
}

export function setAdminLocale(next: AdminLocale): AdminLocale {
  const resolved = resolveAdminLocale(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ADMIN_LOCALE_KEY, resolved);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolved;
    }
    window.dispatchEvent(new CustomEvent(ADMIN_LOCALE_EVENT, { detail: { locale: resolved } }));
  }
  return resolved;
}

const DICT: Record<AdminLocale, Record<string, string>> = {
  'zh-CN': {
    // Nav
    navWorkspace: '工作台',
    navEcosystem: '生态与 AI',
    navSystem: '系统与数据',
    dashboard: '概览',
    articles: '文章管理',
    drafts: '草稿管理',
    media: '图片管理',
    comments: '评论管理',
    themes: '主题管理',
    plugins: '插件管理',
    settings: '系统设置',
    dataManage: '数据管理',
    templates: '文章模板',
    customPages: '自定义页面',
    pipelines: '流水线',
    logs: '系统日志',
    visitBlog: '主站',
    about: '关于',
    logout: '登出',
    searchPlaceholder: '搜索文章、设置或插件…',
    // Dashboard
    welcomeBack: '欢迎回来',
    quickNewArticle: '新建文章',
    quickAiDraft: 'AI 起草大纲',
    kpiArticles: '文章数',
    kpiWords: '总字数',
    kpiVisitors: '总访客 (UV)',
    kpiViews: '总访问 (PV)',
    todayAdded: '今日新增',
    trafficTrend: '访问趋势',
    continueWriting: '继续写作 / 最近更新',
    pendingComments: '待处理评论',
    ecosystemStatus: '生态与运行状态',
    activeThemeLabel: '当前主题',
    activePluginsLabel: '启用插件',
    mcpStatusLabel: 'MCP & WebMCP',
    storageLabel: '存储引擎',
    // Auth & Init
    loginTitle: '登录 VanBlog Studio',
    loginSubtitle: '登录后管理文章、图片和评论。',
    username: '用户名',
    password: '密码',
    signIn: '登 录',
    forgotPassword: '忘记密码',
    initTitle: '初始化 VanBlog',
    initSubtitle: '30 秒完成站点初始化，全新安装默认启用 VanBlog Studio 2.0 主题',
    // Common actions
    save: '保存',
    saveAndApply: '保存并应用',
    cancel: '取消',
    create: '新建',
    edit: '编辑',
    delete: '删除',
    confirm: '确认',
    search: '搜索',
    refresh: '刷新',
    all: '全部',
    builtin: '官方内置',
    custom: '自定义',
    active: '当前启用',
    enabled: '已启用',
    disabled: '已停用',
    installed: '已安装',
    install: '一键安装',
    configure: '配置',
    author: '作者',
    // Editor
    editorSource: '源码模式',
    editorRich: '富文本模式',
    editorSplit: '分栏预览',
    editorPreview: '预览',
    resumeWriting: '继续写作',
    closeMenu: '关闭菜单',
    editorFocus: '聚焦模式',
    editorAiPolish: 'AI 润色',
    editorGeoAudit: 'SEO / GEO 体检',
    editorRevisions: '历史版本',
    editorMeta: '文章信息',
    editorPublish: '发布文章',
    editorSoftBreak: '软换行',
    editorTransferImgs: '转存外链图',
    editorUploadImg: '上传图片',
    editorExportMd: '导出 MD',
    editorBack: '返回',
    // Themes & Plugins
    themeMarketplace: '官方主题市场',
    pluginMarketplace: '官方插件市场',
    installedThemes: '已安装主题',
    installedPlugins: '已安装插件',
    newCustomTheme: '新建自定义主题',
    installCustomPlugin: '安装自定义插件',
    openOfficialMarketplace: '访问官方市场',
    activateTheme: '启用主题',
    // Settings tabs
    grpBasic: '基础与外观',
    grpCore: 'AI 与核心模块',
    grpSecurity: '账号与安全',
    grpMaintenance: '数据与维护',
    tabSiteInfo: '站点配置',
    tabCustomizing: '定制化',
    tabAi: 'AI 助手 & MCP',
    tabCms: 'Headless CMS & Hexo',
    tabWaline: '评论设置',
    tabImg: '图床设置',
    tabUser: '用户设置',
    tabToken: 'Token 管理',
    tabCaddy: 'HTTPS',
    tabBackup: '备份恢复',
    tabMigrate: '迁移助手',
    tabAdvance: '高级设置 & GEO',
  },
  'zh-TW': {
    navWorkspace: '工作台',
    navEcosystem: '生態與 AI',
    navSystem: '系統與資料',
    dashboard: '概覽',
    articles: '文章管理',
    drafts: '草稿管理',
    media: '圖片管理',
    comments: '評論管理',
    themes: '主題管理',
    plugins: '外掛管理',
    settings: '系統設定',
    dataManage: '資料管理',
    templates: '文章範本',
    customPages: '自訂頁面',
    pipelines: '工作流',
    logs: '系統日誌',
    visitBlog: '主站',
    about: '關於',
    logout: '登出',
    searchPlaceholder: '搜尋文章、設定或外掛…',
    welcomeBack: '歡迎回來',
    quickNewArticle: '新增文章',
    quickAiDraft: 'AI 起草大綱',
    kpiArticles: '文章數',
    kpiWords: '總字數',
    kpiVisitors: '總訪客 (UV)',
    kpiViews: '總瀏覽 (PV)',
    todayAdded: '今日新增',
    trafficTrend: '訪問趨勢',
    continueWriting: '繼續寫作 / 最近更新',
    pendingComments: '待處理評論',
    ecosystemStatus: '生態與運行狀態',
    activeThemeLabel: '目前主題',
    activePluginsLabel: '啟用外掛',
    mcpStatusLabel: 'MCP & WebMCP',
    storageLabel: '儲存引擎',
    loginTitle: '登入 VanBlog Studio',
    loginSubtitle: '登入後管理文章、圖片和留言。',
    username: '使用者名稱',
    password: '密碼',
    signIn: '登入',
    forgotPassword: '忘記密碼',
    initTitle: '初始化 VanBlog',
    initSubtitle: '30 秒完成網站初始化，全新安裝預設啟用 VanBlog Studio 2.0 主題',
    save: '儲存',
    saveAndApply: '儲存並套用',
    cancel: '取消',
    create: '新增',
    edit: '編輯',
    delete: '刪除',
    confirm: '確認',
    search: '搜尋',
    refresh: '重新整理',
    all: '全部',
    builtin: '官方內建',
    custom: '自訂',
    active: '目前啟用',
    enabled: '已啟用',
    disabled: '已停用',
    installed: '已安裝',
    install: '一鍵安裝',
    configure: '設定',
    author: '作者',
    editorSource: '原始碼模式',
    editorRich: '富文本模式',
    editorSplit: '分欄預覽',
    editorPreview: '預覽',
    resumeWriting: '繼續寫作',
    closeMenu: '關閉選單',
    editorFocus: '專注模式',
    editorAiPolish: 'AI 潤飾',
    editorGeoAudit: 'SEO / GEO 體檢',
    editorRevisions: '歷史版本',
    editorMeta: '文章資訊',
    editorPublish: '發佈文章',
    editorSoftBreak: '軟換行',
    editorTransferImgs: '轉存外連圖',
    editorUploadImg: '上傳圖片',
    editorExportMd: '匯出 MD',
    editorBack: '返回',
    themeMarketplace: '官方主題市場',
    pluginMarketplace: '官方外掛市場',
    installedThemes: '已安裝主題',
    installedPlugins: '已安裝外掛',
    newCustomTheme: '新增自訂主題',
    installCustomPlugin: '安裝自訂外掛',
    openOfficialMarketplace: '前往官方市場',
    activateTheme: '啟用主題',
    grpBasic: '基礎與外觀',
    grpCore: 'AI 與核心模組',
    grpSecurity: '帳號與安全',
    grpMaintenance: '資料與維護',
    tabSiteInfo: '網站設定',
    tabCustomizing: '客製化',
    tabAi: 'AI 助手 & MCP',
    tabCms: 'Headless CMS & Hexo',
    tabWaline: '評論設定',
    tabImg: '圖床設定',
    tabUser: '使用者設定',
    tabToken: 'Token 管理',
    tabCaddy: 'HTTPS',
    tabBackup: '備份還原',
    tabMigrate: '遷移助手',
    tabAdvance: '進階設定 & GEO',
  },
  en: {
    navWorkspace: 'Workspace',
    navEcosystem: 'Ecosystem & AI',
    navSystem: 'System & Data',
    dashboard: 'Overview',
    articles: 'Articles',
    drafts: 'Drafts',
    media: 'Media',
    comments: 'Comments',
    themes: 'Themes',
    plugins: 'Plugins',
    settings: 'Settings',
    dataManage: 'Data',
    templates: 'Templates',
    customPages: 'Custom Pages',
    pipelines: 'Pipelines',
    logs: 'System Logs',
    visitBlog: 'Visit Blog',
    about: 'About',
    logout: 'Sign Out',
    searchPlaceholder: 'Search posts, settings, plugins…',
    welcomeBack: 'Welcome back',
    quickNewArticle: 'New Article',
    quickAiDraft: 'AI Outline',
    kpiArticles: 'Articles',
    kpiWords: 'Total Words',
    kpiVisitors: 'Visitors (UV)',
    kpiViews: 'Page Views (PV)',
    todayAdded: 'Today',
    trafficTrend: 'Traffic Trend',
    continueWriting: 'Continue Writing & Recent',
    pendingComments: 'Pending Comments',
    ecosystemStatus: 'Ecosystem & Runtime',
    activeThemeLabel: 'Active Theme',
    activePluginsLabel: 'Active Plugins',
    mcpStatusLabel: 'MCP & WebMCP',
    storageLabel: 'Storage',
    loginTitle: 'Sign in to VanBlog Studio',
    loginSubtitle: 'Sign in to manage posts, images and comments.',
    username: 'Username',
    password: 'Password',
    signIn: 'Sign In',
    forgotPassword: 'Forgot password?',
    initTitle: 'Initialize VanBlog',
    initSubtitle: 'Set up your site in 30 seconds — new installs default to VanBlog Studio 2.0',
    save: 'Save',
    saveAndApply: 'Save & Apply',
    cancel: 'Cancel',
    create: 'Create',
    edit: 'Edit',
    delete: 'Delete',
    confirm: 'Confirm',
    search: 'Search',
    refresh: 'Refresh',
    all: 'All',
    builtin: 'Official',
    custom: 'Custom',
    active: 'Active',
    enabled: 'Enabled',
    disabled: 'Disabled',
    installed: 'Installed',
    install: 'One-Click Install',
    configure: 'Configure',
    author: 'Author',
    editorSource: 'Source',
    editorRich: 'Rich Text',
    editorSplit: 'Split Preview',
    editorPreview: 'Preview',
    resumeWriting: 'Resume writing',
    closeMenu: 'Close menu',
    editorFocus: 'Focus',
    editorAiPolish: 'AI Polish',
    editorGeoAudit: 'SEO / GEO',
    editorRevisions: 'History',
    editorMeta: 'Metadata',
    editorPublish: 'Publish',
    editorSoftBreak: 'Soft Break',
    editorTransferImgs: 'Transfer Remote',
    editorUploadImg: 'Upload Image',
    editorExportMd: 'Export MD',
    editorBack: 'Back',
    themeMarketplace: 'Theme Marketplace',
    pluginMarketplace: 'Plugin Marketplace',
    installedThemes: 'Installed Themes',
    installedPlugins: 'Installed Plugins',
    newCustomTheme: 'New Custom Theme',
    installCustomPlugin: 'Install Custom Plugin',
    openOfficialMarketplace: 'Official Marketplace',
    activateTheme: 'Activate',
    grpBasic: 'General & Appearance',
    grpCore: 'AI & Core Modules',
    grpSecurity: 'Account & Security',
    grpMaintenance: 'Data & Maintenance',
    tabSiteInfo: 'Site Settings',
    tabCustomizing: 'Customization',
    tabAi: 'AI Assistant & MCP',
    tabCms: 'Headless CMS & Hexo',
    tabWaline: 'Comments',
    tabImg: 'Image Host',
    tabUser: 'Account',
    tabToken: 'API Tokens',
    tabCaddy: 'HTTPS',
    tabBackup: 'Backup & Restore',
    tabMigrate: 'Migration',
    tabAdvance: 'Advanced & GEO',
  },
};

export function t(key: string, locale?: AdminLocale): string {
  const loc = resolveAdminLocale(locale || getAdminLocale());
  return DICT[loc]?.[key] ?? DICT['zh-CN']?.[key] ?? key;
}

export function localizeItem(item: any, locale?: AdminLocale): { name: string; description: string } {
  if (!item) return { name: '', description: '' };
  const loc = resolveAdminLocale(locale || getAdminLocale());
  const i18nEntry = item.manifest?.i18n?.[loc];
  return {
    name: i18nEntry?.name || item.name || item.themeId || item.pluginId || '',
    description: i18nEntry?.description || item.description || '',
  };
}

export function localizeFieldLabel(field: any, locale?: AdminLocale): string {
  const loc = resolveAdminLocale(locale || getAdminLocale());
  if (loc === 'en' && field.labelEn) return field.labelEn;
  if (loc === 'zh-TW' && field.labelTw) return field.labelTw;
  return field.label || field.key;
}

export function useAdminLocale() {
  const [locale, setLocaleState] = useState<AdminLocale>(() => getAdminLocale());

  useEffect(() => {
    const onChange = (e: any) => {
      setLocaleState(resolveAdminLocale(e?.detail?.locale || getAdminLocale()));
    };
    window.addEventListener(ADMIN_LOCALE_EVENT, onChange);
    return () => window.removeEventListener(ADMIN_LOCALE_EVENT, onChange);
  }, []);

  const updateLocale = (next: AdminLocale) => {
    setLocaleState(setAdminLocale(next));
  };

  return {
    locale,
    setLocale: updateLocale,
    t: (key: string) => t(key, locale),
    localizeItem: (item: any) => localizeItem(item, locale),
    localizeFieldLabel: (field: any) => localizeFieldLabel(field, locale),
  };
}
