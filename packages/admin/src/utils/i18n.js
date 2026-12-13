import { useEffect, useState } from 'react';

export const ADMIN_LOCALE_KEY = 'vanblog_admin_locale';
export const ADMIN_LOCALE_EVENT = 'vanblog:admin-locale-change';

export const ADMIN_LOCALES = [
  { code: 'zh-CN', shortLabel: '简', label: '简体中文' },
  { code: 'en', shortLabel: 'EN', label: 'English' },
  { code: 'zh-TW', shortLabel: '繁', label: '繁體中文' },
];

export function resolveAdminLocale(raw) {
  if (!raw) return 'zh-CN';
  const norm = String(raw).trim().toLowerCase();
  if (norm === 'en' || norm.startsWith('en-') || norm.startsWith('en_')) return 'en';
  if (norm === 'zh-tw' || norm === 'zh_tw' || norm === 'zh-hk' || norm === 'zh-hant') {
    return 'zh-TW';
  }
  return 'zh-CN';
}

export function getAdminLocale() {
  if (typeof window === 'undefined') return 'zh-CN';
  try {
    return resolveAdminLocale(window.localStorage.getItem(ADMIN_LOCALE_KEY));
  } catch {
    return 'zh-CN';
  }
}

export function setAdminLocale(next) {
  const resolved = resolveAdminLocale(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ADMIN_LOCALE_KEY, resolved);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolved;
    }
    window.dispatchEvent(new CustomEvent(ADMIN_LOCALE_EVENT, { detail: { locale: resolved } }));
  }
  return resolved;
}

const MENU_TRANSLATIONS = {
  en: {
    分析概览: 'Analytics',
    文章管理: 'Articles',
    草稿管理: 'Drafts',
    图片管理: 'Media',
    评论管理: 'Comments',
    主题管理: 'Themes',
    插件管理: 'Plugins',
    站点管理: 'Site',
    系统设置: 'Settings',
    数据管理: 'Data',
    文章模板: 'Templates',
    自定义页面: 'Custom Pages',
    流水线: 'Pipelines',
    日志管理: 'Logs',
    图形编辑器: 'Editor',
    代码编辑器: 'Code Editor',
    关于: 'About',
    主站: 'Visit Blog',
    登出: 'Sign Out',
  },
  'zh-TW': {
    分析概览: '分析概覽',
    文章管理: '文章管理',
    草稿管理: '草稿管理',
    图片管理: '圖片管理',
    评论管理: '評論管理',
    主题管理: '主題管理',
    插件管理: '外掛管理',
    站点管理: '網站管理',
    系统设置: '系統設定',
    数据管理: '資料管理',
    文章模板: '文章範本',
    自定义页面: '自訂頁面',
    流水线: '工作流',
    日志管理: '日誌管理',
    图形编辑器: '圖形編輯器',
    代码编辑器: '程式碼編輯器',
    关于: '關於',
    主站: '前往主站',
    登出: '登出',
  },
};

const DICT = {
  'zh-CN': {
    // Common
    siteLink: '主站',
    aboutLink: '关于',
    logout: '登出',
    language: '语言',
    switchLanguage: '切换界面语言',
    all: '全部',
    builtin: '官方内置',
    custom: '自定义',
    active: '当前启用',
    enabled: '已启用',
    disabled: '已停用',
    install: '一键安装',
    installed: '已安装',
    configure: '配置',
    delete: '删除',
    uninstall: '卸载',
    saveAndApply: '保存并应用',
    openOfficialMarketplace: '访问官方市场',
    author: '作者',
    inspiration: '设计灵感',
    // Login
    loginSubtitle: 'VanBlog 博客管理后台',
    usernamePlaceholder: '用户名',
    usernameRequired: '用户名是必填项！',
    passwordPlaceholder: '密码',
    passwordRequired: '密码是必填项！',
    autoLogin: '自动登录',
    forgotPassword: '忘记密码',
    // Welcome
    tabOverview: '数据概览',
    tabViewer: '访客统计',
    tabArticle: '文章分析',
    // SystemConfig groups & tabs
    grpBasic: '基础与外观',
    grpCore: 'AI 与核心模块',
    grpSecurity: '账号与安全',
    grpMaintenance: '数据与维护',
    tabSiteInfo: '站点配置',
    tabCustomizing: '定制化',
    tabAi: 'AI 助手 & MCP',
    tabWaline: '评论设置',
    tabImg: '图床设置',
    tabUser: '用户设置',
    tabToken: 'Token 管理',
    tabCaddy: 'HTTPS',
    tabBackup: '备份恢复',
    tabMigrate: '迁移助手',
    tabAdvance: '高级设置',
    // Theme Manager
    themeTitle: '主题管理',
    themeTip: '支持 10 套原创多语言内置主题、官方主题市场一键安装、代码高亮与自定义 CSS/Head/Script',
    themeTabInstalled: '已安装主题',
    themeTabMarketplace: '官方主题市场',
    themeCreateBtn: '新建自定义主题',
    themeActivate: '启用主题',
    themeEdit: '配置与代码',
    themeDeleteConfirm: '确定删除该自定义主题吗？',
    themeNoDesc: '暂无简介',
    themeSwitchSuccess: '切换主题成功，已触发前台渲染',
    themeSaveSuccess: '主题配置已保存',
    themeCreateSuccess: '创建自定义主题成功',
    themeInstallSuccess: '已从官方市场安装主题',
    themeDeleteSuccess: '已删除主题',
    themeCatClassic: '经典',
    themeCatEditorial: '阅读',
    themeCatMinimal: '极简',
    themeCatModern: '现代',
    themeCatDeveloper: '极客',
    themeMarketHint: '来自 vanblog.mereith.com 官方主题市场，持续更新维护。所有内置与官方主题均完整支持亮/暗模式与多语言。',
    // Plugin Manager
    pluginTitle: '插件管理',
    pluginTip: '支持 12 款官方实用插件与自定义钩子/前台插槽，可在官方插件市场浏览与一键安装',
    pluginTabInstalled: '已安装插件',
    pluginTabMarketplace: '官方插件市场',
    pluginInstallBtn: '安装自定义插件',
    pluginDeleteConfirm: '确定卸载该自定义插件吗？',
    pluginNoDesc: '暂无说明',
    pluginEnabledMsg: '已启用',
    pluginDisabledMsg: '已停用',
    pluginSaveSuccess: '插件配置已更新',
    pluginInstallSuccess: '插件安装成功',
    pluginDeleteSuccess: '已卸载插件',
    pluginCatReading: '阅读体验',
    pluginCatSeo: 'SEO 收录',
    pluginCatInteraction: '互动增长',
    pluginCatOps: '运维通知',
    pluginCatAi: 'AI 增强',
    pluginMarketHint: '来自 vanblog.mereith.com 官方插件市场，持续更新维护。支持前台插槽注入与服务端生命周期钩子。',
    // Comment Manager
    commentTitle: '内置评论管理',
    commentTip: '支持审核、置顶、回复、批量处理以及从旧版 Waline 一键迁移历史评论',
    commentAll: '全部',
    commentApproved: '已通过',
    commentWaiting: '待审核',
    commentSpam: '垃圾评论',
    commentMigrate: '从 Waline 迁移',
  },
  'zh-TW': {
    siteLink: '前往主站',
    aboutLink: '關於',
    logout: '登出',
    language: '語言',
    switchLanguage: '切換介面語言',
    all: '全部',
    builtin: '官方內建',
    custom: '自訂',
    active: '目前啟用',
    enabled: '已啟用',
    disabled: '已停用',
    install: '一鍵安裝',
    installed: '已安裝',
    configure: '設定',
    delete: '刪除',
    uninstall: '解除安裝',
    saveAndApply: '儲存並套用',
    openOfficialMarketplace: '前往官方市場',
    author: '作者',
    inspiration: '設計靈感',
    loginSubtitle: 'VanBlog 部落格管理後台',
    usernamePlaceholder: '使用者名稱',
    usernameRequired: '請輸入使用者名稱！',
    passwordPlaceholder: '密碼',
    passwordRequired: '請輸入密碼！',
    autoLogin: '自動登入',
    forgotPassword: '忘記密碼',
    tabOverview: '資料概覽',
    tabViewer: '訪客統計',
    tabArticle: '文章分析',
    grpBasic: '基礎與外觀',
    grpCore: 'AI 與核心模組',
    grpSecurity: '帳號與安全',
    grpMaintenance: '資料與維護',
    tabSiteInfo: '網站設定',
    tabCustomizing: '客製化',
    tabAi: 'AI 助手 & MCP',
    tabWaline: '評論設定',
    tabImg: '圖床設定',
    tabUser: '使用者設定',
    tabToken: 'Token 管理',
    tabCaddy: 'HTTPS',
    tabBackup: '備份還原',
    tabMigrate: '遷移助手',
    tabAdvance: '進階設定',
    themeTitle: '主題管理',
    themeTip: '支援 10 套原創多語系內建主題、官方主題市場一鍵安裝、程式碼高亮與自訂 CSS/Head/Script',
    themeTabInstalled: '已安裝主題',
    themeTabMarketplace: '官方主題市場',
    themeCreateBtn: '新增自訂主題',
    themeActivate: '啟用主題',
    themeEdit: '設定與程式碼',
    themeDeleteConfirm: '確定刪除此自訂主題嗎？',
    themeNoDesc: '暫無簡介',
    themeSwitchSuccess: '切換主題成功，已觸發前台渲染',
    themeSaveSuccess: '主題設定已儲存',
    themeCreateSuccess: '建立自訂主題成功',
    themeInstallSuccess: '已從官方市場安裝主題',
    themeDeleteSuccess: '已刪除主題',
    themeCatClassic: '經典',
    themeCatEditorial: '閱讀',
    themeCatMinimal: '極簡',
    themeCatModern: '現代',
    themeCatDeveloper: '極客',
    themeMarketHint: '來自 vanblog.mereith.com 官方主題市場，持續更新維護。所有主題完整支援亮/暗模式與多語系。',
    pluginTitle: '外掛管理',
    pluginTip: '支援 12 款官方實用外掛與自訂鉤子/前台插槽，可於官方市場瀏覽與一鍵安裝',
    pluginTabInstalled: '已安裝外掛',
    pluginTabMarketplace: '官方外掛市場',
    pluginInstallBtn: '安裝自訂外掛',
    pluginDeleteConfirm: '確定解除安裝此自訂外掛嗎？',
    pluginNoDesc: '暫無說明',
    pluginEnabledMsg: '已啟用',
    pluginDisabledMsg: '已停用',
    pluginSaveSuccess: '外掛設定已更新',
    pluginInstallSuccess: '外掛安裝成功',
    pluginDeleteSuccess: '已解除安裝外掛',
    pluginCatReading: '閱讀體驗',
    pluginCatSeo: 'SEO 收錄',
    pluginCatInteraction: '互動成長',
    pluginCatOps: '維運通知',
    pluginCatAi: 'AI 增強',
    pluginMarketHint: '來自 vanblog.mereith.com 官方外掛市場，持續更新維護。',
    commentTitle: '內建評論管理',
    commentTip: '支援審核、置頂、回覆、批次處理與舊版 Waline 歷史評論一鍵遷移',
    commentAll: '全部',
    commentApproved: '已通過',
    commentWaiting: '待審核',
    commentSpam: '垃圾評論',
    commentMigrate: '從 Waline 遷移',
  },
  en: {
    siteLink: 'Visit Blog',
    aboutLink: 'About',
    logout: 'Sign Out',
    language: 'Language',
    switchLanguage: 'Switch Admin Language',
    all: 'All',
    builtin: 'Official',
    custom: 'Custom',
    active: 'Active',
    enabled: 'Active',
    disabled: 'Disabled',
    install: 'One-Click Install',
    installed: 'Installed',
    configure: 'Configure',
    delete: 'Delete',
    uninstall: 'Uninstall',
    saveAndApply: 'Save & Apply',
    openOfficialMarketplace: 'Open Official Marketplace',
    author: 'Author',
    inspiration: 'Inspired by',
    loginSubtitle: 'VanBlog Admin Dashboard',
    usernamePlaceholder: 'Username',
    usernameRequired: 'Username is required!',
    passwordPlaceholder: 'Password',
    passwordRequired: 'Password is required!',
    autoLogin: 'Remember me',
    forgotPassword: 'Forgot password?',
    tabOverview: 'Overview',
    tabViewer: 'Traffic',
    tabArticle: 'Articles',
    grpBasic: 'General & Appearance',
    grpCore: 'AI & Core Modules',
    grpSecurity: 'Account & Security',
    grpMaintenance: 'Data & Maintenance',
    tabSiteInfo: 'Site Settings',
    tabCustomizing: 'Customization',
    tabAi: 'AI Assistant & MCP',
    tabWaline: 'Comments',
    tabImg: 'Image Host',
    tabUser: 'Account',
    tabToken: 'API Tokens',
    tabCaddy: 'HTTPS',
    tabBackup: 'Backup & Restore',
    tabMigrate: 'Migration',
    tabAdvance: 'Advanced',
    themeTitle: 'Themes',
    themeTip:
      '10 original i18n-ready themes, official Theme Marketplace sync, code highlighting, and custom CSS/Head/Script.',
    themeTabInstalled: 'Installed Themes',
    themeTabMarketplace: 'Theme Marketplace',
    themeCreateBtn: 'New Custom Theme',
    themeActivate: 'Activate',
    themeEdit: 'Customize',
    themeDeleteConfirm: 'Delete this custom theme?',
    themeNoDesc: 'No description yet.',
    themeSwitchSuccess: 'Theme activated and storefront revalidation triggered.',
    themeSaveSuccess: 'Theme settings saved.',
    themeCreateSuccess: 'Custom theme created.',
    themeInstallSuccess: 'Theme installed from marketplace.',
    themeDeleteSuccess: 'Theme deleted.',
    themeCatClassic: 'Classic',
    themeCatEditorial: 'Editorial',
    themeCatMinimal: 'Minimal',
    themeCatModern: 'Modern',
    themeCatDeveloper: 'Developer',
    themeMarketHint:
      'Curated from vanblog.mereith.com Official Theme Marketplace. All official themes support Light/Dark mode, responsive layouts, and full i18n.',
    pluginTitle: 'Plugins',
    pluginTip:
      '12 official ready-to-use plugins, custom server hooks, frontend slots, and one-click installs from the Plugin Marketplace.',
    pluginTabInstalled: 'Installed Plugins',
    pluginTabMarketplace: 'Plugin Marketplace',
    pluginInstallBtn: 'Install Custom Plugin',
    pluginDeleteConfirm: 'Uninstall this custom plugin?',
    pluginNoDesc: 'No description yet.',
    pluginEnabledMsg: 'Enabled',
    pluginDisabledMsg: 'Disabled',
    pluginSaveSuccess: 'Plugin settings updated.',
    pluginInstallSuccess: 'Plugin installed.',
    pluginDeleteSuccess: 'Plugin uninstalled.',
    pluginCatReading: 'Reading',
    pluginCatSeo: 'SEO',
    pluginCatInteraction: 'Engagement',
    pluginCatOps: 'Operations',
    pluginCatAi: 'AI',
    pluginMarketHint:
      'Curated from vanblog.mereith.com Official Plugin Marketplace. Supports frontend slots and sandboxed lifecycle hooks.',
    commentTitle: 'Built-in Comments',
    commentTip: 'Moderate, pin, reply, filter spam, and migrate legacy Waline comments in one click.',
    commentAll: 'All',
    commentApproved: 'Approved',
    commentWaiting: 'Pending',
    commentSpam: 'Spam',
    commentMigrate: 'Migrate from Waline',
  },
};

export function t(key, locale) {
  const loc = resolveAdminLocale(locale || getAdminLocale());
  return DICT[loc]?.[key] ?? DICT['zh-CN']?.[key] ?? key;
}

export function translateMenu(name, locale) {
  const loc = resolveAdminLocale(locale || getAdminLocale());
  if (loc === 'zh-CN') return name;
  return MENU_TRANSLATIONS[loc]?.[name] || name;
}

export function localizeItem(item, locale) {
  if (!item) return { name: '', description: '' };
  const loc = resolveAdminLocale(locale || getAdminLocale());
  const i18nEntry = item.manifest?.i18n?.[loc];
  return {
    name: i18nEntry?.name || item.name || item.themeId || item.pluginId || '',
    description: i18nEntry?.description || item.description || '',
  };
}

export function localizeFieldLabel(field, locale) {
  const loc = resolveAdminLocale(locale || getAdminLocale());
  if (loc === 'en' && field.labelEn) return field.labelEn;
  if (loc === 'zh-TW' && field.labelTw) return field.labelTw;
  return field.label || field.key;
}

export function useAdminLocale() {
  const [locale, setLocaleState] = useState(() => getAdminLocale());

  useEffect(() => {
    const onChange = (e) => {
      setLocaleState(resolveAdminLocale(e?.detail?.locale || getAdminLocale()));
    };
    window.addEventListener(ADMIN_LOCALE_EVENT, onChange);
    return () => window.removeEventListener(ADMIN_LOCALE_EVENT, onChange);
  }, []);

  const updateLocale = (next) => {
    const resolved = setAdminLocale(next);
    setLocaleState(resolved);
  };

  return {
    locale,
    setLocale: updateLocale,
    t: (key) => t(key, locale),
    translateMenu: (name) => translateMenu(name, locale),
    localizeItem: (item) => localizeItem(item, locale),
    localizeFieldLabel: (field) => localizeFieldLabel(field, locale),
  };
}
