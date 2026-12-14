import { Copy, Cpu, Download, Globe, Plug, Plus, RefreshCw, Shield, Sparkles, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  NativeSelect,
  Switch,
  Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { buildAdminWebMcpTools, getBrowserModelContext } from '@/lib/webmcp';

const SETTING_GROUPS = [
  {
    key: 'grpBasic',
    items: [
      { key: 'siteInfo', labelKey: 'tabSiteInfo' },
      { key: 'customizing', labelKey: 'tabCustomizing' },
    ],
  },
  {
    key: 'grpCore',
    items: [
      { key: 'ai', labelKey: 'tabAi' },
      { key: 'cms', labelKey: 'tabCms' },
      { key: 'waline', labelKey: 'tabWaline' },
      { key: 'img', labelKey: 'tabImg' },
    ],
  },
  {
    key: 'grpSecurity',
    items: [
      { key: 'user', labelKey: 'tabUser' },
      { key: 'token', labelKey: 'tabToken' },
      { key: 'caddy', labelKey: 'tabCaddy' },
    ],
  },
  {
    key: 'grpMaintenance',
    items: [
      { key: 'backup', labelKey: 'tabBackup' },
      { key: 'advance', labelKey: 'tabAdvance' },
    ],
  },
];

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useAdminLocale();
  const tab = searchParams.get('tab') || 'siteInfo';

  const [siteInfo, setSiteInfo] = useState<any>({});
  const [layoutCfg, setLayoutCfg] = useState<any>({});
  const [aiCfg, setAiCfg] = useState<any>({});
  const [testingMcpId, setTestingMcpId] = useState<string | null>(null);
  const [mcpProbeMap, setMcpProbeMap] = useState<Record<string, any>>({});
  const [newMcp, setNewMcp] = useState({ name: '', url: '', authHeader: '', readOnly: false });
  const [newSkill, setNewSkill] = useState({ name: '', description: '', prompt: '' });
  const [walineCfg, setWalineCfg] = useState<any>({});
  const [staticCfg, setStaticCfg] = useState<any>({});
  const [tokens, setTokens] = useState<any[]>([]);
  const [newTokenName, setNewTokenName] = useState('');
  const [collaborators, setCollaborators] = useState<any[]>([]);
  const [newCollab, setNewCollab] = useState({ name: '', nickname: '', password: '' });
  const [testingS3, setTestingS3] = useState(false);
  const [httpsRedirect, setHttpsRedirect] = useState(false);
  const [isrMode, setIsrMode] = useState('onDemand');
  const [testingAi, setTestingAi] = useState(false);
  const [cmsCfg, setCmsCfg] = useState<any>({
    headlessCmsMode: false,
    externalFrontendUrl: '',
    corsOrigins: '*',
    webhookUrl: '',
    webhookSecret: '',
  });
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [otaStatus, setOtaStatus] = useState<any>(null);
  const [otaSettings, setOtaSettings] = useState<any>({
    region: 'auto',
    customManifestUrl: '',
    customMirrorBase: '',
  });
  const [otaCheck, setOtaCheck] = useState<any>(null);
  const [checkingOta, setCheckingOta] = useState(false);
  const [applyingOta, setApplyingOta] = useState(false);
  const [rollingBackOta, setRollingBackOta] = useState(false);

  const webmcpSupported = Boolean(getBrowserModelContext());
  const webmcpTools = buildAdminWebMcpTools();

  const setTab = (k: string) => setSearchParams({ tab: k });

  useEffect(() => {
    if (tab === 'siteInfo' || tab === 'advance') {
      api.getSiteInfo().then((r) => setSiteInfo(r?.data || {}));
    }
    if (tab === 'customizing') {
      api.getLayoutConfig().then((r) => setLayoutCfg(r?.data || {}));
    }
    if (tab === 'ai') {
      api.getAiSetting().then((r) => setAiCfg(r?.data || {}));
    }
    if (tab === 'cms') {
      api.getCmsSetting().then((r) => {
        if (r?.data) setCmsCfg(r.data);
      });
    }
    if (tab === 'waline') {
      api.getWalineConfig().then((r) => setWalineCfg(r?.data || {}));
    }
    if (tab === 'img') {
      api.getStaticSetting().then((r) => setStaticCfg(r?.data || {}));
    }
    if (tab === 'token') {
      api.getTokens().then((r) => setTokens(Array.isArray(r?.data) ? r.data : []));
    }
    if (tab === 'user') {
      api.getCollaborators().then((r) => setCollaborators(Array.isArray(r?.data) ? r.data : []));
    }
    if (tab === 'caddy') {
      api.getHttpsConfig().then((r) => setHttpsRedirect(Boolean(r?.data?.redirect)));
    }
    if (tab === 'advance') {
      api.getISRConfig().then((r) => setIsrMode(r?.data?.mode || 'onDemand'));
      api.getOtaStatus().then((r) => {
        if (r?.data) {
          setOtaStatus(r.data);
          if (r.data.settings) setOtaSettings(r.data.settings);
          if (r.data.lastCheck) setOtaCheck(r.data.lastCheck);
        }
      });
    }
  }, [tab]);

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        vanblog: {
          url: `${typeof window !== 'undefined' ? window.location.origin : 'https://your-blog.com'}/api/mcp`,
          headers: { Authorization: 'Bearer YOUR_API_TOKEN' },
        },
      },
    },
    null,
    2,
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{t('settings')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          站点配置、AI / MCP / WebMCP、GEO 爬虫策略、图床存储与备份恢复
        </p>
      </div>

      {/* Mobile selector */}
      <div className="lg:hidden">
        <NativeSelect value={tab} onChange={(e) => setTab(e.target.value)}>
          {SETTING_GROUPS.map((g) => (
            <optgroup key={g.key} label={t(g.key)}>
              {g.items.map((it) => (
                <option key={it.key} value={it.key}>
                  {t(it.labelKey)}
                </option>
              ))}
            </optgroup>
          ))}
        </NativeSelect>
      </div>

      <div className="flex gap-5 items-start">
        {/* Desktop Grouped Sidebar */}
        <Card className="hidden lg:block w-56 shrink-0 p-2 space-y-3 sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain">
          {SETTING_GROUPS.map((g) => (
            <div key={g.key}>
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t(g.key)}
              </div>
              <div className="space-y-0.5">
                {g.items.map((it) => (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => setTab(it.key)}
                    className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                      tab === it.key
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {t(it.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </Card>

        {/* Active Settings Content */}
        <div className="flex-1 min-w-0 space-y-4">
          {tab === 'siteInfo' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold">{t('tabSiteInfo')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <Label>站点名称</Label>
                  <Input
                    value={siteInfo.siteName || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, siteName: e.target.value })}
                  />
                </div>
                <div>
                  <Label>站点 URL (baseUrl)</Label>
                  <Input
                    value={siteInfo.baseUrl || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, baseUrl: e.target.value })}
                  />
                </div>
                <div>
                  <Label>作者名称</Label>
                  <Input
                    value={siteInfo.author || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, author: e.target.value })}
                  />
                </div>
                <div>
                  <Label>作者简介 (authorDesc)</Label>
                  <Input
                    value={siteInfo.authorDesc || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, authorDesc: e.target.value })}
                  />
                </div>
                <div>
                  <Label>前台默认语言 (i18n)</Label>
                  <NativeSelect
                    value={siteInfo.siteLanguage || 'zh-CN'}
                    onChange={(e) => setSiteInfo({ ...siteInfo, siteLanguage: e.target.value })}
                  >
                    <option value="zh-CN">简体中文 (zh-CN)</option>
                    <option value="en">English (en)</option>
                    <option value="zh-TW">繁體中文 (zh-TW)</option>
                  </NativeSelect>
                </div>
                <div>
                  <Label>默认明暗模式</Label>
                  <NativeSelect
                    value={siteInfo.defaultTheme || 'auto'}
                    onChange={(e) => setSiteInfo({ ...siteInfo, defaultTheme: e.target.value })}
                  >
                    <option value="auto">跟随系统 (auto)</option>
                    <option value="light">浅色 (light)</option>
                    <option value="dark">暗色 (dark)</option>
                  </NativeSelect>
                </div>
                <div className="sm:col-span-2">
                  <Label>站点描述 (siteDesc)</Label>
                  <Input
                    value={siteInfo.siteDesc || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, siteDesc: e.target.value })}
                  />
                </div>
                <div>
                  <Label>站点 Logo URL</Label>
                  <Input
                    placeholder="https://..."
                    value={siteInfo.siteLogo || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, siteLogo: e.target.value })}
                  />
                </div>
                <div>
                  <Label>站点暗色 Logo URL（可选）</Label>
                  <Input
                    placeholder="https://..."
                    value={siteInfo.siteLogoDark || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, siteLogoDark: e.target.value })}
                  />
                </div>
                <div>
                  <Label>作者头像 URL (authorLogo)</Label>
                  <Input
                    placeholder="https://..."
                    value={siteInfo.authorLogo || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, authorLogo: e.target.value })}
                  />
                </div>
                <div>
                  <Label>浏览器图标 URL (favicon)</Label>
                  <Input
                    placeholder="https://..."
                    value={siteInfo.favicon || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, favicon: e.target.value })}
                  />
                </div>
                <div>
                  <Label>建站日期 (since)</Label>
                  <Input
                    placeholder="2024-01-01"
                    value={siteInfo.since || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, since: e.target.value })}
                  />
                </div>
                <div>
                  <Label>每页文章数 (1–50)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={siteInfo.articlesPerPage ?? 5}
                    onChange={(e) =>
                      setSiteInfo({ ...siteInfo, articlesPerPage: Number(e.target.value) || 5 })
                    }
                  />
                </div>
                <div>
                  <Label>文章过期提醒天数</Label>
                  <Input
                    type="number"
                    min={1}
                    value={siteInfo.expirationDays ?? 30}
                    onChange={(e) =>
                      setSiteInfo({ ...siteInfo, expirationDays: Number(e.target.value) || 30 })
                    }
                  />
                </div>
                <div>
                  <Label>ICP 备案号（可选）</Label>
                  <Input
                    value={siteInfo.beianNumber || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, beianNumber: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Google Analytics ID（可选）</Label>
                  <Input
                    placeholder="G-XXXXXXXXXX"
                    value={siteInfo.gaAnalysisId || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, gaAnalysisId: e.target.value })}
                  />
                </div>
                <div>
                  <Label>百度统计 ID（可选）</Label>
                  <Input
                    value={siteInfo.baiduAnalysisId || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, baiduAnalysisId: e.target.value })}
                  />
                </div>

                {/* Feature & Display Toggles */}
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {[
                    {
                      key: 'showAdminButton',
                      label: '导航栏显示「进入后台」按钮',
                      desc: '在前台右上角/移动端菜单展示 /admin 入口',
                      defaultOn: true,
                    },
                    {
                      key: 'showEditButton',
                      label: '文章旁显示「编辑」按钮',
                      desc: '已登录博主在前台文章标题旁可直接跳转编辑',
                      defaultOn: true,
                    },
                    {
                      key: 'enableComment',
                      label: '开启全站评论功能',
                      desc: '控制前台文章/友链/关于页评论区与评论数展示',
                      defaultOn: true,
                    },
                    {
                      key: 'showRSS',
                      label: '导航栏显示 RSS 订阅按钮',
                      desc: '展示 /feed.xml 与 /atom.xml 订阅入口',
                      defaultOn: true,
                    },
                    {
                      key: 'showCopyRight',
                      label: '文章底部显示版权声明',
                      desc: '展示原创/转载协议与原文链接',
                      defaultOn: true,
                    },
                    {
                      key: 'showDonateButton',
                      label: '文章底部显示赞赏按钮',
                      desc: '在文章末尾展示赞赏 / 打赏二维码入口',
                      defaultOn: true,
                    },
                    {
                      key: 'showDonateInfo',
                      label: '关于页显示捐赠列表',
                      desc: '在关于页展示已录入的捐赠人列表',
                      defaultOn: false,
                    },
                    {
                      key: 'showViewCount',
                      label: '文章展示阅读量计数',
                      desc: '在首页与文章详情页展示访问阅读数',
                      defaultOn: true,
                    },
                    {
                      key: 'showExpirationReminder',
                      label: '显示文章时效过期提醒',
                      desc: '超过设定天数未更新的文章顶部显示提示条',
                      defaultOn: true,
                    },
                    {
                      key: 'showSubMenu',
                      label: '顶部显示分类二级导航栏',
                      desc: '在导航栏下方固定一行分类快捷入口',
                      defaultOn: false,
                    },
                    {
                      key: 'openArticleLinksInNewWindow',
                      label: '新标签页打开文章链接',
                      desc: '从首页或列表点击文章时在新窗口打开',
                      defaultOn: false,
                    },
                    {
                      key: 'defaultExpandAllCategories',
                      label: '分类页默认展开全部分类',
                      desc: '访问 /category 时自动展开每个分类下的文章',
                      defaultOn: false,
                    },
                  ].map((item) => {
                    const val = siteInfo[item.key];
                    const checked =
                      val === undefined || val === null || val === ''
                        ? item.defaultOn
                        : String(val) === 'true';
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium">{item.label}</div>
                          <div className="text-[11px] text-muted-foreground">{item.desc}</div>
                        </div>
                        <Switch
                          checked={checked}
                          onCheckedChange={(v) =>
                            setSiteInfo({ ...siteInfo, [item.key]: v ? 'true' : 'false' })
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={async () => {
                    const res = await api.updateSiteInfo(siteInfo);
                    if (res?.statusCode === 200) toast.success('站点配置已保存');
                    else toast.error(res?.message || '保存失败');
                  }}
                >
                  {t('save')}
                </Button>
              </div>
            </Card>
          )}

          {tab === 'customizing' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold">{t('tabCustomizing')}</h2>
              <div>
                <Label>自定义 CSS</Label>
                <Textarea
                  rows={5}
                  className="font-mono text-xs"
                  value={layoutCfg.css || ''}
                  onChange={(e) => setLayoutCfg({ ...layoutCfg, css: e.target.value })}
                />
              </div>
              <div>
                <Label>自定义 Script</Label>
                <Textarea
                  rows={4}
                  className="font-mono text-xs"
                  value={layoutCfg.script || ''}
                  onChange={(e) => setLayoutCfg({ ...layoutCfg, script: e.target.value })}
                />
              </div>
              <div>
                <Label>自定义 HTML</Label>
                <Textarea
                  rows={4}
                  className="font-mono text-xs"
                  value={layoutCfg.html || ''}
                  onChange={(e) => setLayoutCfg({ ...layoutCfg, html: e.target.value })}
                />
              </div>
              <div>
                <Label>自定义 Head HTML（注入到 &lt;head&gt; 内）</Label>
                <Textarea
                  rows={4}
                  className="font-mono text-xs"
                  placeholder='<meta name="verify" content="..." />'
                  value={layoutCfg.head || ''}
                  onChange={(e) => setLayoutCfg({ ...layoutCfg, head: e.target.value })}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={async () => {
                    const res = await api.updateLayoutConfig(layoutCfg);
                    if (res?.statusCode === 200) toast.success('定制化代码已保存');
                    else toast.error(res?.message || '保存失败');
                  }}
                >
                  {t('save')}
                </Button>
              </div>
            </Card>
          )}

          {tab === 'ai' && (
            <div className="space-y-4">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-500" />
                    AI 模型与内置运营 Agent 配置（OpenAI 兼容 / Anthropic / DeepSeek）
                  </h2>
                  <Switch
                    checked={Boolean(aiCfg.enabled)}
                    onCheckedChange={(v) => setAiCfg({ ...aiCfg, enabled: v })}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-muted-foreground mr-1">快捷预设:</span>
                  {[
                    { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
                    { label: 'DeepSeek R1', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-reasoner' },
                    { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
                    { label: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-5' },
                    { label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'deepseek/deepseek-chat' },
                    { label: 'Ollama', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:14b' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setAiCfg({
                          ...aiCfg,
                          enabled: true,
                          baseUrl: preset.baseUrl,
                          model: preset.model,
                        })
                      }
                      className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] text-foreground/85 hover:border-[#3465ef]/50 hover:bg-muted cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label>API Base URL</Label>
                    <Input
                      placeholder="https://api.deepseek.com/v1"
                      value={aiCfg.baseUrl || ''}
                      onChange={(e) => setAiCfg({ ...aiCfg, baseUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>模型名称 (Model)</Label>
                    <Input
                      placeholder="deepseek-chat / gpt-4o-mini / claude-sonnet-4-5"
                      value={aiCfg.model || ''}
                      onChange={(e) => setAiCfg({ ...aiCfg, model: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>API Key</Label>
                    <Input
                      type="password"
                      placeholder="sk-..."
                      value={aiCfg.apiKey || ''}
                      onChange={(e) => setAiCfg({ ...aiCfg, apiKey: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>站点自定义系统提示词（可选）</Label>
                    <Textarea
                      rows={2}
                      placeholder="例如：我的博客偏向云原生与工程实战，写文章避免空泛套话，优先使用中文…"
                      value={aiCfg.systemPrompt || ''}
                      onChange={(e) => setAiCfg({ ...aiCfg, systemPrompt: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    disabled={testingAi}
                    onClick={async () => {
                      setTestingAi(true);
                      try {
                        const res = await api.testAiConnection(aiCfg);
                        if (res?.data?.ok) {
                          toast.success(`AI 接口连通正常 (${res.data.latencyMs ?? 0}ms)`);
                        } else {
                          toast.error(res?.data?.message || res?.message || '连接失败');
                        }
                      } finally {
                        setTestingAi(false);
                      }
                    }}
                  >
                    测试连接
                  </Button>
                  <Button
                    onClick={async () => {
                      const res = await api.updateAiSetting(aiCfg);
                      if (res?.statusCode === 200) {
                        if (res.data) setAiCfg(res.data);
                        toast.success('AI 配置已保存');
                      } else {
                        toast.error(res?.message || '保存失败');
                      }
                    }}
                  >
                    {t('save')}
                  </Button>
                </div>
              </Card>

              <Card data-testid="external-mcp-card" className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Plug className="h-4 w-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold">
                      外接自定义 MCP Server（供内置 Studio Agent 调用）
                    </h3>
                  </div>
                  <Badge variant="secondary">
                    {(aiCfg.mcpServers || []).filter((s: any) => s.enabled !== false).length} Active
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  接入任意 Streamable HTTP JSON-RPC 2.0 MCP Server（如搜索、GitHub、Notion、Fetch 或自建服务），保存后按 ⌘J 唤出内置 Agent 即可自动发现并调用外部工具。
                </p>

                {(aiCfg.mcpServers || []).length > 0 && (
                  <div className="space-y-2.5">
                    {(aiCfg.mcpServers || []).map((srv: any, idx: number) => {
                      const probe = mcpProbeMap[srv.id || idx];
                      return (
                        <div
                          key={srv.id || idx}
                          className="rounded-lg border border-border bg-muted/25 p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold">{srv.name || srv.id}</span>
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  id: {srv.id}
                                </span>
                                {srv.readOnly && <Badge variant="secondary">只读自动</Badge>}
                              </div>
                              <div className="font-mono text-[11px] text-muted-foreground truncate">
                                {srv.url}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Switch
                                checked={srv.enabled !== false}
                                onCheckedChange={(checked) => {
                                  const next = [...(aiCfg.mcpServers || [])];
                                  next[idx] = { ...srv, enabled: checked };
                                  setAiCfg({ ...aiCfg, mcpServers: next });
                                }}
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={testingMcpId === (srv.id || String(idx))}
                                onClick={async () => {
                                  const key = srv.id || String(idx);
                                  setTestingMcpId(key);
                                  try {
                                    const res = await api.testExternalMcp(srv);
                                    const d = res?.data;
                                    setMcpProbeMap((prev) => ({ ...prev, [key]: d }));
                                    if (d?.ok) {
                                      toast.success(
                                        `连接成功：发现 ${d.tools?.length || 0} 个工具 (${d.latencyMs}ms)`,
                                      );
                                    } else {
                                      toast.error(d?.error || res?.message || 'MCP 连接失败');
                                    }
                                  } finally {
                                    setTestingMcpId(null);
                                  }
                                }}
                              >
                                测试并发现工具
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const next = (aiCfg.mcpServers || []).filter(
                                    (_: any, i: number) => i !== idx,
                                  );
                                  setAiCfg({ ...aiCfg, mcpServers: next });
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                              </Button>
                            </div>
                          </div>
                          {probe && (
                            <div className="text-[11px] border-t border-border/60 pt-2">
                              {probe.ok ? (
                                <div className="space-y-1">
                                  <div className="text-emerald-600 dark:text-emerald-400 font-medium">
                                    ✓ {probe.serverInfo?.name || srv.name} · {probe.tools?.length || 0} tools · {probe.latencyMs}ms
                                  </div>
                                  {probe.tools?.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {probe.tools.slice(0, 12).map((t: any) => (
                                        <span
                                          key={t.name}
                                          className="rounded bg-card border border-border px-1.5 py-0.5 font-mono text-[10px]"
                                        >
                                          {t.name}
                                        </span>
                                      ))}
                                      {probe.tools.length > 12 && (
                                        <span className="text-muted-foreground">
                                          +{probe.tools.length - 12} more
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="text-red-500">✕ {probe.error || '连接失败'}</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="rounded-lg border border-dashed border-border p-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <Label>名称</Label>
                      <Input
                        placeholder="例如：Exa Search / GitHub MCP"
                        value={newMcp.name}
                        onChange={(e) => setNewMcp({ ...newMcp, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Streamable HTTP URL</Label>
                      <Input
                        placeholder="https://example.com/mcp"
                        value={newMcp.url}
                        onChange={(e) => setNewMcp({ ...newMcp, url: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label>Authorization Header（可选，如 Bearer xxx）</Label>
                      <Input
                        type="password"
                        placeholder="Bearer your-token"
                        value={newMcp.authHeader}
                        onChange={(e) => setNewMcp({ ...newMcp, authHeader: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                      <Switch
                        checked={newMcp.readOnly}
                        onCheckedChange={(v) => setNewMcp({ ...newMcp, readOnly: v })}
                      />
                      <span>标记为只读工具（免审批自动执行）</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const name = newMcp.name.trim();
                          const url = newMcp.url.trim();
                          if (!name || !url) {
                            toast.error('请填写名称和 MCP URL');
                            return;
                          }
                          const id = name
                            .toLowerCase()
                            .replace(/[^a-z0-9_-]+/g, '_')
                            .replace(/^_+|_+$/g, '')
                            .slice(0, 20) || `mcp_${Date.now().toString(36)}`;
                          const headers: Record<string, string> = {};
                          if (newMcp.authHeader.trim()) {
                            headers.Authorization = newMcp.authHeader.trim();
                          }
                          const next = [
                            ...(aiCfg.mcpServers || []),
                            { id, name, url, enabled: true, readOnly: newMcp.readOnly, headers },
                          ];
                          setAiCfg({ ...aiCfg, mcpServers: next });
                          setNewMcp({ name: '', url: '', authHeader: '', readOnly: false });
                          toast.info('已添加到列表，请点击下方保存生效');
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        添加 MCP
                      </Button>
                      <Button
                        size="sm"
                        onClick={async () => {
                          const res = await api.updateAiSetting(aiCfg);
                          if (res?.statusCode === 200) {
                            if (res.data) setAiCfg(res.data);
                            toast.success('外部 MCP 配置已保存');
                          } else {
                            toast.error(res?.message || '保存失败');
                          }
                        }}
                      >
                        保存 MCP 配置
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">自定义 Agent Skills（可选）</h3>
                  <Badge variant="secondary">{(aiCfg.customSkills || []).length} Custom</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  除内置 5 套运营 Skills 外，可为特定专栏、周报模板或审核口径添加自定义 Skill，立即出现在 ⌘J 面板中。
                </p>
                {(aiCfg.customSkills || []).length > 0 && (
                  <div className="space-y-2">
                    {(aiCfg.customSkills || []).map((sk: any, idx: number) => (
                      <div
                        key={sk.id || idx}
                        className="flex items-start justify-between gap-2 rounded-lg border border-border bg-muted/25 p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold">{sk.name}</div>
                          {sk.description && (
                            <div className="text-[11px] text-muted-foreground">{sk.description}</div>
                          )}
                          <div className="mt-1 text-[11px] text-foreground/80 line-clamp-2">
                            {sk.prompt}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const next = (aiCfg.customSkills || []).filter(
                              (_: any, i: number) => i !== idx,
                            );
                            setAiCfg({ ...aiCfg, customSkills: next });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Input
                    placeholder="Skill 名称（如：周报整理）"
                    value={newSkill.name}
                    onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                  />
                  <Input
                    placeholder="一句话说明（可选）"
                    value={newSkill.description}
                    onChange={(e) => setNewSkill({ ...newSkill, description: e.target.value })}
                  />
                  <div className="sm:col-span-2">
                    <Textarea
                      rows={2}
                      placeholder="Skill 系统提示词，例如：汇总本周发布的文章和评论，输出一篇结构化周报草稿…"
                      value={newSkill.prompt}
                      onChange={(e) => setNewSkill({ ...newSkill, prompt: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!newSkill.name.trim() || !newSkill.prompt.trim()) {
                        toast.error('请填写 Skill 名称和提示词');
                        return;
                      }
                      const next = [
                        ...(aiCfg.customSkills || []),
                        {
                          id: `custom_${Date.now().toString(36)}`,
                          name: newSkill.name.trim(),
                          description: newSkill.description.trim(),
                          prompt: newSkill.prompt.trim(),
                        },
                      ];
                      setAiCfg({ ...aiCfg, customSkills: next });
                      setNewSkill({ name: '', description: '', prompt: '' });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加 Skill
                  </Button>
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = await api.updateAiSetting(aiCfg);
                      if (res?.statusCode === 200) {
                        if (res.data) setAiCfg(res.data);
                        toast.success('自定义 Skills 已保存');
                      } else {
                        toast.error(res?.message || '保存失败');
                      }
                    }}
                  >
                    保存 Skills
                  </Button>
                </div>
              </Card>

              <Card data-testid="webmcp-status-card" className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4" />
                    <h3 className="text-sm font-semibold">
                      浏览器原生 WebMCP (<code className="font-mono text-xs">document.modelContext</code>)
                    </h3>
                  </div>
                  <Badge variant={webmcpSupported ? 'success' : 'secondary'}>
                    {webmcpSupported ? 'Browser Active' : 'Ready (Standby)'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  VanBlog 前台与后台均已注册标准 W3C/Chrome WebMCP 工具；支持 WebMCP 的浏览器 AI 助手可直接调用，无需模拟点击。
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {webmcpTools.map((tool) => (
                    <div
                      key={tool.name}
                      className="rounded-lg border border-border bg-muted/40 p-2.5 text-xs"
                    >
                      <div className="font-mono font-semibold text-foreground">{tool.name}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                        {tool.description}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    服务端 MCP Server (<code className="font-mono text-xs">/api/mcp</code> · 50 Tools)
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(mcpSnippet);
                      toast.success('MCP 配置已复制');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    复制配置
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  覆盖文章/草稿/版本、分类/标签、评论与违禁词、站点配置/菜单/友链/社交/关于/自定义页面/自定义代码、主题/插件、深度访客与内容健康分析、图床与 ISR 全链路。
                </p>
                <pre className="rounded-lg bg-muted p-3 font-mono text-xs overflow-x-auto">
                  {mcpSnippet}
                </pre>
              </Card>
            </div>
          )}

          {tab === 'waline' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold">内置评论与通知设置</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center justify-between border border-border rounded-lg p-3">
                  <span className="text-xs font-medium">先审后发（评论需审核）</span>
                  <Switch
                    checked={Boolean(walineCfg.commentAudit)}
                    onCheckedChange={(v) => setWalineCfg({ ...walineCfg, commentAudit: v })}
                  />
                </div>
                <div className="flex items-center justify-between border border-border rounded-lg p-3">
                  <span className="text-xs font-medium">强制填写邮箱</span>
                  <Switch
                    checked={Boolean(walineCfg.requireEmail)}
                    onCheckedChange={(v) => setWalineCfg({ ...walineCfg, requireEmail: v })}
                  />
                </div>
                <div className="flex items-center justify-between border border-border rounded-lg p-3">
                  <span className="text-xs font-medium">仅登录用户可评论</span>
                  <Switch
                    checked={Boolean(walineCfg.forceLoginComment)}
                    onCheckedChange={(v) => setWalineCfg({ ...walineCfg, forceLoginComment: v })}
                  />
                </div>
                <div className="flex items-center justify-between border border-border rounded-lg p-3">
                  <span className="text-xs font-medium">启用文章表情回应 (Reaction)</span>
                  <Switch
                    checked={walineCfg.enableReaction !== false && walineCfg.enableReaction !== 'false'}
                    onCheckedChange={(v) => setWalineCfg({ ...walineCfg, enableReaction: v })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>评论违禁词（每行一个或用逗号分隔）</Label>
                  <Textarea
                    rows={3}
                    placeholder="广告词1, 违禁词2"
                    value={
                      Array.isArray(walineCfg.forbiddenWords)
                        ? walineCfg.forbiddenWords.join(', ')
                        : walineCfg.forbiddenWords || ''
                    }
                    onChange={(e) =>
                      setWalineCfg({
                        ...walineCfg,
                        forbiddenWords: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between border border-border rounded-lg p-3 sm:col-span-2">
                  <span className="text-xs font-medium">启用 SMTP 邮件通知</span>
                  <Switch
                    checked={Boolean(walineCfg['smtp.enabled'] === true || walineCfg['smtp.enabled'] === 'true')}
                    onCheckedChange={(v) => setWalineCfg({ ...walineCfg, 'smtp.enabled': v })}
                  />
                </div>
                <div>
                  <Label>SMTP Host</Label>
                  <Input
                    placeholder="smtp.resend.com"
                    value={walineCfg['smtp.host'] ?? walineCfg.smtp?.host ?? ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, 'smtp.host': e.target.value })}
                  />
                </div>
                <div>
                  <Label>SMTP Port</Label>
                  <Input
                    type="number"
                    placeholder="465"
                    value={walineCfg['smtp.port'] ?? 465}
                    onChange={(e) => setWalineCfg({ ...walineCfg, 'smtp.port': Number(e.target.value) || 465 })}
                  />
                </div>
                <div>
                  <Label>SMTP User</Label>
                  <Input
                    value={walineCfg['smtp.user'] || ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, 'smtp.user': e.target.value })}
                  />
                </div>
                <div>
                  <Label>SMTP Password</Label>
                  <Input
                    type="password"
                    value={walineCfg['smtp.password'] || ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, 'smtp.password': e.target.value })}
                  />
                </div>
                <div>
                  <Label>发件人名称 (sender.name)</Label>
                  <Input
                    value={walineCfg['sender.name'] || ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, 'sender.name': e.target.value })}
                  />
                </div>
                <div>
                  <Label>发件人邮箱 (sender.email)</Label>
                  <Input
                    value={walineCfg['sender.email'] || ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, 'sender.email': e.target.value })}
                  />
                </div>
                <div>
                  <Label>博主通知邮箱 (authorEmail)</Label>
                  <Input
                    value={walineCfg.authorEmail || ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, authorEmail: e.target.value })}
                  />
                </div>
                <div>
                  <Label>评论通知 Webhook（可选）</Label>
                  <Input
                    placeholder="https://..."
                    value={walineCfg.webhook || ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, webhook: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={async () => {
                    const forbiddenWords = Array.isArray(walineCfg.forbiddenWords)
                      ? walineCfg.forbiddenWords
                      : String(walineCfg.forbiddenWords || '')
                          .split(/[\n,，]/)
                          .map((s) => s.trim())
                          .filter(Boolean);
                    const res = await api.updateWalineConfig({ ...walineCfg, forbiddenWords });
                    if (res?.statusCode === 200) toast.success('评论配置已保存');
                    else toast.error(res?.message || '保存失败');
                  }}
                >
                  {t('save')}
                </Button>
              </div>
            </Card>
          )}

          {tab === 'img' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold">图床存储与压缩设置（Local / S3 / R2 / AVIF）</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <Label>存储后端</Label>
                  <NativeSelect
                    value={staticCfg.storageType || 'local'}
                    onChange={(e) => setStaticCfg({ ...staticCfg, storageType: e.target.value })}
                  >
                    <option value="local">本地存储 (local)</option>
                    <option value="s3">原生 S3 / R2 / MinIO / OSS (s3)</option>
                    <option value="picgo">PicGo</option>
                  </NativeSelect>
                </div>
                <div>
                  <Label>图片压缩格式</Label>
                  <NativeSelect
                    value={staticCfg.compressFormat || 'webp'}
                    onChange={(e) => setStaticCfg({ ...staticCfg, compressFormat: e.target.value })}
                  >
                    <option value="webp">WebP</option>
                    <option value="avif">AVIF</option>
                  </NativeSelect>
                </div>
                <div className="flex items-center justify-between border border-border rounded-lg p-3">
                  <span className="text-xs font-medium">启用上传自动压缩</span>
                  <Switch
                    checked={Boolean(staticCfg.enableWebp)}
                    onCheckedChange={(v) => setStaticCfg({ ...staticCfg, enableWebp: v })}
                  />
                </div>
                <div className="flex items-center justify-between border border-border rounded-lg p-3">
                  <span className="text-xs font-medium">启用图片水印</span>
                  <Switch
                    checked={Boolean(staticCfg.enableWaterMark)}
                    onCheckedChange={(v) => setStaticCfg({ ...staticCfg, enableWaterMark: v })}
                  />
                </div>
                {staticCfg.enableWaterMark && (
                  <div className="sm:col-span-2">
                    <Label>水印文字 (waterMarkText)</Label>
                    <Input
                      placeholder="例如：@Mereith"
                      value={staticCfg.waterMarkText || ''}
                      onChange={(e) => setStaticCfg({ ...staticCfg, waterMarkText: e.target.value })}
                    />
                  </div>
                )}
                {staticCfg.storageType === 's3' && (
                  <>
                    <div>
                      <Label>S3 Endpoint</Label>
                      <Input
                        placeholder="https://<account>.r2.cloudflarestorage.com"
                        value={staticCfg.s3Config?.endpoint || ''}
                        onChange={(e) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), endpoint: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>S3 Region</Label>
                      <Input
                        placeholder="auto / us-east-1"
                        value={staticCfg.s3Config?.region || ''}
                        onChange={(e) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), region: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>S3 Bucket</Label>
                      <Input
                        value={staticCfg.s3Config?.bucket || ''}
                        onChange={(e) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), bucket: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>公开访问前缀 URL (publicBaseUrl，可选)</Label>
                      <Input
                        placeholder="https://cdn.example.com"
                        value={staticCfg.s3Config?.publicBaseUrl || ''}
                        onChange={(e) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), publicBaseUrl: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>Access Key ID</Label>
                      <Input
                        value={staticCfg.s3Config?.accessKeyId || ''}
                        onChange={(e) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), accessKeyId: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>Secret Access Key</Label>
                      <Input
                        type="password"
                        value={staticCfg.s3Config?.secretAccessKey || ''}
                        onChange={(e) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), secretAccessKey: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>路径前缀 (pathPrefix，可选)</Label>
                      <Input
                        placeholder="blog/img"
                        value={staticCfg.s3Config?.pathPrefix || ''}
                        onChange={(e) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), pathPrefix: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between border border-border rounded-lg p-3">
                      <span className="text-xs font-medium">Path-Style 访问 (forcePathStyle)</span>
                      <Switch
                        checked={staticCfg.s3Config?.forcePathStyle !== false}
                        onCheckedChange={(v) =>
                          setStaticCfg({
                            ...staticCfg,
                            s3Config: { ...(staticCfg.s3Config || {}), forcePathStyle: v },
                          })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="flex justify-end gap-2">
                {staticCfg.storageType === 's3' && (
                  <Button
                    variant="outline"
                    disabled={testingS3}
                    onClick={async () => {
                      setTestingS3(true);
                      try {
                        const res = await api.testS3({ s3Config: staticCfg.s3Config });
                        if (res?.statusCode === 200 && res?.data?.ok !== false) {
                          toast.success('S3 存储连接测试通过');
                        } else {
                          toast.error(res?.data?.message || res?.message || 'S3 连接失败');
                        }
                      } finally {
                        setTestingS3(false);
                      }
                    }}
                  >
                    {testingS3 ? '测试中…' : '测试 S3 连接'}
                  </Button>
                )}
                <Button
                  onClick={async () => {
                    const res = await api.updateStaticSetting(staticCfg);
                    if (res?.statusCode === 200) toast.success('图床配置已保存');
                    else toast.error(res?.message || '保存失败');
                  }}
                >
                  {t('save')}
                </Button>
              </div>
            </Card>
          )}

          {tab === 'token' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold">API Token 管理（用于 MCP Server &amp; 自动化脚本）</h2>
              <div className="flex gap-2">
                <Input
                  placeholder="Token 名称（例如 claude-code）"
                  value={newTokenName}
                  onChange={(e) => setNewTokenName(e.target.value)}
                />
                <Button
                  onClick={async () => {
                    if (!newTokenName.trim()) return;
                    const res = await api.createToken({ name: newTokenName.trim() });
                    if (res?.statusCode === 200) {
                      setNewTokenName('');
                      toast.success('Token 已创建');
                      const list = await api.getTokens();
                      setTokens(Array.isArray(list?.data) ? list.data : []);
                    } else {
                      toast.error(res?.message || '创建 Token 失败');
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  创建
                </Button>
              </div>
              <div className="divide-y divide-border">
                {tokens.map((tk) => (
                  <div key={tk._id || tk.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium">{tk.name}</div>
                      <div className="font-mono text-muted-foreground truncate max-w-md">{tk.token}</div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard.writeText(tk.token);
                          toast.success('已复制 Token');
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          const res = await api.deleteToken(tk._id || tk.id);
                          if (res?.statusCode === 200) {
                            setTokens((prev) => prev.filter((x) => (x._id || x.id) !== (tk._id || tk.id)));
                            toast.success('已删除 Token');
                          } else {
                            toast.error(res?.message || '删除 Token 失败');
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === 'user' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold">协作者管理</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <Input
                  placeholder="用户名 *"
                  value={newCollab.name}
                  onChange={(e) => setNewCollab({ ...newCollab, name: e.target.value })}
                />
                <Input
                  placeholder="显示昵称"
                  value={newCollab.nickname}
                  onChange={(e) => setNewCollab({ ...newCollab, nickname: e.target.value })}
                />
                <Input
                  type="password"
                  placeholder="登录密码 *"
                  value={newCollab.password}
                  onChange={(e) => setNewCollab({ ...newCollab, password: e.target.value })}
                />
                <Button
                  onClick={async () => {
                    if (!newCollab.name.trim() || !newCollab.password) {
                      toast.error('请填写协作者用户名和密码');
                      return;
                    }
                    const res = await api.createCollaborator({
                      name: newCollab.name.trim(),
                      nickname: newCollab.nickname.trim() || newCollab.name.trim(),
                      password: newCollab.password,
                      permission: ['all'],
                    });
                    if (res?.statusCode === 200) {
                      setNewCollab({ name: '', nickname: '', password: '' });
                      toast.success('协作者已添加');
                      const list = await api.getCollaborators();
                      setCollaborators(Array.isArray(list?.data) ? list.data : []);
                    } else {
                      toast.error(res?.message || '添加协作者失败');
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加协作者
                </Button>
              </div>
              {collaborators.length === 0 ? (
                <div className="text-xs text-muted-foreground py-4">暂无协作者</div>
              ) : (
                <div className="divide-y divide-border">
                  {collaborators.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-medium">{c.name}</span> ({c.nickname})
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          if (!window.confirm(`确定移除协作者 ${c.name}？`)) return;
                          const res = await api.deleteCollaborator(c.id);
                          if (res?.statusCode === 200) {
                            setCollaborators((prev) => prev.filter((x) => x.id !== c.id));
                            toast.success('已移除协作者');
                          } else {
                            toast.error(res?.message || '移除失败');
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'caddy' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4" />
                HTTPS 自动证书与重定向
              </h2>
              <div className="flex items-center justify-between border border-border rounded-lg p-3">
                <span className="text-xs font-medium">自动将 HTTP 重定向到 HTTPS</span>
                <Switch
                  checked={httpsRedirect}
                  onCheckedChange={async (v) => {
                    const prev = httpsRedirect;
                    setHttpsRedirect(v);
                    const res = await api.setHttpsConfig({ redirect: v });
                    if (res?.statusCode === 200) toast.success('HTTPS 配置已更新');
                    else {
                      setHttpsRedirect(prev);
                      toast.error(res?.message || '更新失败');
                    }
                  }}
                />
              </div>
            </Card>
          )}

          {tab === 'backup' && (
            <Card className="p-5 space-y-4">
              <h2 className="text-sm font-semibold">全站数据备份与恢复</h2>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={async () => {
                    const blob = await api.exportBackup();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `vanblog-backup-${Date.now()}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast.success('备份文件已下载');
                  }}
                >
                  <Download className="h-4 w-4" />
                  导出全站 JSON 备份
                </Button>
                <label className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3.5 text-sm font-medium hover:bg-muted cursor-pointer">
                  <Upload className="h-4 w-4" />
                  导入备份恢复
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const res = await api.importBackup(f);
                      if (res?.statusCode === 200) toast.success('备份恢复成功');
                      else toast.error(res?.message || '恢复失败');
                    }}
                  />
                </label>
              </div>
            </Card>
          )}

          {tab === 'advance' && (
            <div className="space-y-4">
              <Card className="p-5 space-y-4">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  GEO &amp; AI 爬虫策略 (<code className="font-mono text-xs">robots.txt</code> + <code className="font-mono text-xs">llms.txt</code>)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label>AI 爬虫策略预设 (aiCrawlerPolicy)</Label>
                    <NativeSelect
                      data-testid="ai-crawler-policy-select"
                      value={siteInfo.aiCrawlerPolicy || 'allow_all'}
                      onChange={(e) =>
                        setSiteInfo({ ...siteInfo, aiCrawlerPolicy: e.target.value })
                      }
                    >
                      <option value="allow_all">全部允许（默认，最大化 AI 搜索与引用）</option>
                      <option value="search_only">
                        仅允许 AI 搜索引用（允许 OAI-SearchBot/Perplexity，禁止训练爬虫）
                      </option>
                      <option value="block_ai">禁止全部已知 AI 爬虫</option>
                    </NativeSelect>
                  </div>
                  <div className="flex flex-col justify-end gap-1 text-xs">
                    <div className="flex flex-wrap gap-2">
                      <a href="/llms.txt" target="_blank" rel="noreferrer" className="underline">
                        /llms.txt
                      </a>
                      <a href="/llms-full.txt" target="_blank" rel="noreferrer" className="underline">
                        /llms-full.txt
                      </a>
                      <a href="/feed.json" target="_blank" rel="noreferrer" className="underline">
                        /feed.json
                      </a>
                      <a href="/robots.txt" target="_blank" rel="noreferrer" className="underline">
                        /robots.txt
                      </a>
                    </div>
                  </div>
                </div>
                <div>
                  <Label>自定义 robots.txt（留空时按上方 AI 爬虫策略自动生成）</Label>
                  <Textarea
                    rows={4}
                    className="font-mono text-xs"
                    value={siteInfo.robotsTxt || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, robotsTxt: e.target.value })}
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    onClick={async () => {
                      const res = await api.updateSiteInfo(siteInfo);
                      if (res?.statusCode === 200) toast.success('GEO / robots.txt 配置已保存');
                      else toast.error(res?.message || '保存失败');
                    }}
                  >
                    保存 GEO 策略
                  </Button>
                </div>
              </Card>

              <Card data-testid="ota-hot-update-card" className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 text-indigo-500" />
                      系统版本与一键热更新（OTA · 国内外双线镜像）
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Ed25519 签名校验 + SHA256 完整性保护 + 30 秒健康检查异常自动回滚，无需 SSH 重建容器即可完成常规迭代。
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary">
                      当前 {otaStatus?.version || '—'}
                    </Badge>
                    <Badge variant={otaStatus?.activeSource === 'ota' ? 'success' : 'secondary'}>
                      {otaStatus?.activeSource === 'ota' ? 'OTA 运行中' : '基础镜像'}
                    </Badge>
                  </div>
                </div>

                {otaStatus?.lastError && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                    上次热更提示：{otaStatus.lastError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                    <div className="text-muted-foreground">底层镜像 / 依赖指纹</div>
                    <div className="font-mono font-semibold mt-0.5 truncate">
                      {otaStatus?.baseImageVersion || '—'} · ABI v{otaStatus?.otaAbi ?? 1}
                      {otaStatus?.depsHash ? ` · ${otaStatus.depsHash.slice(0, 8)}` : ''}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                    <div className="text-muted-foreground">守护进程 / 数据卷可用空间</div>
                    <div className="font-semibold mt-0.5">
                      {otaStatus?.isDemo
                        ? '演示站已禁用'
                        : !otaStatus?.otaEnabled
                          ? '已通过环境变量关闭'
                          : otaStatus?.supervisorAvailable
                            ? `就绪${otaStatus?.dataDirFreeMiB != null ? ` · 可用 ${otaStatus.dataDirFreeMiB} MiB` : ''}`
                            : '非容器守护模式（仅支持检查）'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                    <div className="text-muted-foreground">已缓存可回滚版本</div>
                    <div className="font-mono mt-0.5 truncate">
                      {(otaStatus?.installedReleases || []).length > 0
                        ? otaStatus.installedReleases.join(', ')
                        : '仅基础镜像'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label>更新线路策略</Label>
                    <NativeSelect
                      value={otaSettings.region || 'auto'}
                      onChange={(e) =>
                        setOtaSettings({ ...otaSettings, region: e.target.value })
                      }
                    >
                      <option value="auto">自动双线择优（国内 + 海外）</option>
                      <option value="cn">国内优先（官网 / 镜像加速）</option>
                      <option value="global">海外优先（GitHub Releases）</option>
                    </NativeSelect>
                  </div>
                  <div>
                    <Label>自定义 Manifest URL（可选）</Label>
                    <Input
                      placeholder="留空使用官方国内外多源自动回退"
                      value={otaSettings.customManifestUrl || ''}
                      onChange={(e) =>
                        setOtaSettings({ ...otaSettings, customManifestUrl: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label>自定义更新包镜像前缀（可选）</Label>
                    <Input
                      placeholder="例如 https://cdn.example.com/vanblog-ota"
                      value={otaSettings.customMirrorBase || ''}
                      onChange={(e) =>
                        setOtaSettings({ ...otaSettings, customMirrorBase: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      disabled={checkingOta || applyingOta}
                      onClick={async () => {
                        setCheckingOta(true);
                        try {
                          const r = await api.checkOtaUpdate(otaSettings);
                          if (r?.statusCode === 200 && r.data) {
                            setOtaCheck(r.data);
                            toast.success(
                              r.data.hasUpdate
                                ? `发现新版本 ${r.data.latestVersion}（${r.data.mirrorUsed} · ${r.data.latencyMs}ms）`
                                : `已是最新版本 ${r.data.currentVersion}`,
                            );
                          } else {
                            toast.error(r?.message || '检查更新失败');
                          }
                        } finally {
                          setCheckingOta(false);
                        }
                      }}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${checkingOta ? 'animate-spin' : ''}`} />
                      检查更新
                    </Button>
                    <Button
                      variant="outline"
                      onClick={async () => {
                        const r = await api.updateOtaSettings(otaSettings);
                        if (r?.statusCode === 200) toast.success('更新线路配置已保存');
                        else toast.error(r?.message || '保存失败');
                      }}
                    >
                      保存线路设置
                    </Button>
                  </div>

                  {(otaStatus?.activeSource === 'ota' || otaStatus?.previousVersion) &&
                    otaStatus?.supervisorAvailable && (
                      <Button
                        variant="outline"
                        disabled={rollingBackOta || applyingOta}
                        onClick={async () => {
                          setRollingBackOta(true);
                          try {
                            const r = await api.rollbackOtaUpdate({});
                            if (r?.statusCode === 200) {
                              toast.success(
                                `正在回滚至 ${r.data?.targetVersion || '上一版本'}，页面将自动刷新…`,
                              );
                              setTimeout(() => window.location.reload(), 4500);
                            } else {
                              toast.error(r?.message || '回滚失败');
                              setRollingBackOta(false);
                            }
                          } catch {
                            setRollingBackOta(false);
                          }
                        }}
                      >
                        回滚上一版本
                      </Button>
                    )}
                </div>

                {otaCheck && (
                  <div className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">
                          最新签名版本：{otaCheck.latestVersion}
                        </span>
                        <Badge variant={otaCheck.hasUpdate ? 'success' : 'secondary'}>
                          {otaCheck.hasUpdate ? '可升级' : '已是最新'}
                        </Badge>
                        {otaCheck.bundleSize || otaCheck.manifest?.bundle?.size ? (
                          <span className="text-muted-foreground font-mono text-[11px]">
                            {((otaCheck.manifest?.bundle?.size || 0) / 1024 / 1024).toFixed(1)} MiB
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        命中源：{otaCheck.mirrorUsed} ({otaCheck.latencyMs}ms) · Ed25519 已验签
                      </span>
                    </div>

                    {otaCheck.manifest?.notes && (
                      <pre className="rounded-lg border border-border/70 bg-card p-2.5 text-[11px] whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                        {otaCheck.manifest.notes}
                      </pre>
                    )}

                    {otaCheck.canHotUpdate ? (
                      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          ✓ 兼容当前底包，支持后台一键 5 秒无感热更新（失败自动回滚）
                        </span>
                        <Button
                          disabled={applyingOta || !otaCheck.hasUpdate}
                          onClick={async () => {
                            setApplyingOta(true);
                            try {
                              const r = await api.applyOtaUpdate({ region: otaSettings.region });
                              if (r?.statusCode === 200) {
                                toast.success(
                                  `已下载验签 ${r.data?.targetVersion}（源：${r.data?.mirrorUsed}），正在平滑重启并等待健康检查…`,
                                );
                                // Poll until new server responds HTTP 200
                                const started = Date.now();
                                const timer = window.setInterval(async () => {
                                  if (Date.now() - started > 45000) {
                                    window.clearInterval(timer);
                                    setApplyingOta(false);
                                    toast.error('等待新版本重启超时，请手动刷新查看状态');
                                    return;
                                  }
                                  try {
                                    const st = await api.getOtaStatus();
                                    if (st?.statusCode === 200 && st.data?.version) {
                                      window.clearInterval(timer);
                                      toast.success(`热更新完成，当前版本 ${st.data.version}`);
                                      window.location.reload();
                                    }
                                  } catch {
                                    // expected during 1-3s restart window
                                  }
                                }, 1500);
                              } else {
                                toast.error(r?.message || '热更新失败');
                                setApplyingOta(false);
                              }
                            } catch {
                              setApplyingOta(false);
                            }
                          }}
                        >
                          {applyingOta ? '正在下载验签并切换…' : `一键热更新到 ${otaCheck.latestVersion}`}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        <div className="text-amber-700 dark:text-amber-300">
                          ⚠ {otaCheck.incompatibilityReason || '当前环境需使用 Docker 镜像升级'}
                        </div>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 rounded bg-card border border-border px-2.5 py-1.5 font-mono text-[11px] overflow-x-auto">
                            {otaCheck.dockerUpgradeHint}
                          </code>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(otaCheck.dockerUpgradeHint || '');
                              toast.success('升级命令已复制');
                            }}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            复制
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-semibold">增量静态渲染 (ISR)</h3>
                <div className="flex flex-wrap items-center gap-3">
                  <NativeSelect
                    className="w-48"
                    value={isrMode}
                    onChange={async (e) => {
                      const prev = isrMode;
                      setIsrMode(e.target.value);
                      const res = await api.updateISRConfig({ mode: e.target.value });
                      if (res?.statusCode === 200) toast.success('ISR 模式已更新');
                      else {
                        setIsrMode(prev);
                        toast.error(res?.message || 'ISR 模式更新失败');
                      }
                    }}
                  >
                    <option value="onDemand">按需实时渲染 (onDemand)</option>
                    <option value="delay">延时自动渲染 (delay)</option>
                  </NativeSelect>
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const res = await api.activeISR();
                      if (res?.statusCode === 200) toast.success('已触发全站增量渲染');
                      else toast.error(res?.message || '触发渲染失败');
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    立即全站渲染
                  </Button>
                </div>
              </Card>
            </div>
          )}

          {tab === 'cms' && (
            <div data-testid="headless-cms-settings" className="space-y-4">
              <Card className="p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold">Headless CMS 模式与外部前端桥接</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    可将 VanBlog 纯粹作为写作、AI 润色、图床、MCP 与内容管理 CMS，驱动 Hexo / Astro / Next.js 外部前台
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <div className="text-xs font-medium">启用纯 Headless CMS 模式</div>
                    <div className="text-[11px] text-muted-foreground">
                      开启后（或设置环境变量 VAN_BLOG_CMS_ONLY=true），首页展示 CMS 状态引导页，内容通过 /api/public/cms/export 对外提供
                    </div>
                  </div>
                  <Switch
                    data-testid="cms-mode-switch"
                    checked={Boolean(cmsCfg.headlessCmsMode)}
                    onCheckedChange={(v) => setCmsCfg({ ...cmsCfg, headlessCmsMode: v })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>外部前台站点 URL（可选）</Label>
                    <Input
                      placeholder="https://blog.example.com"
                      value={cmsCfg.externalFrontendUrl || ''}
                      onChange={(e) => setCmsCfg({ ...cmsCfg, externalFrontendUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Headless API CORS 白名单</Label>
                    <Input
                      placeholder="* 或 https://blog.example.com"
                      value={cmsCfg.corsOrigins || '*'}
                      onChange={(e) => setCmsCfg({ ...cmsCfg, corsOrigins: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>内容变更重建 Webhook URL（Vercel / Hexo Bridge / GitHub Actions）</Label>
                    <Input
                      data-testid="cms-webhook-input"
                      placeholder="http://127.0.0.1:4321/webhook"
                      value={cmsCfg.webhookUrl || ''}
                      onChange={(e) => setCmsCfg({ ...cmsCfg, webhookUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Webhook Secret（可选，写入 X-VanBlog-Secret 请求头）</Label>
                    <Input
                      type="password"
                      placeholder="可选密钥"
                      value={cmsCfg.webhookSecret || ''}
                      onChange={(e) => setCmsCfg({ ...cmsCfg, webhookSecret: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    disabled={testingWebhook || !cmsCfg.webhookUrl}
                    onClick={async () => {
                      setTestingWebhook(true);
                      try {
                        const r = await api.testCmsWebhook();
                        if (r?.data?.ok) toast.success('Webhook 触发成功');
                        else toast.error(r?.data?.error || '触发失败或未配置');
                      } finally {
                        setTestingWebhook(false);
                      }
                    }}
                  >
                    测试触发 Webhook
                  </Button>
                  <Button
                    data-testid="save-cms-btn"
                    onClick={async () => {
                      const r = await api.updateCmsSetting(cmsCfg);
                      if (r?.statusCode === 200) toast.success('Headless CMS 配置已保存');
                      else toast.error(r?.message || '保存失败');
                    }}
                  >
                    保存 CMS 配置
                  </Button>
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-semibold">Hexo 桥接一键同步（packages/hexo-bridge）</h3>
                <p className="text-xs text-muted-foreground">
                  用 VanBlog 写作与管理内容，自动同步为标准 Hexo Front Matter Markdown 并驱动任意 Hexo 主题（Fluid / NexT / Butterfly / Cactus）：
                </p>
                <pre className="rounded-lg bg-zinc-950 p-3.5 text-[11px] font-mono text-zinc-200 overflow-x-auto">
{`# 1. 拉取全部公开文章到 Hexo source/_posts
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs pull \\
  --url ${typeof window !== 'undefined' ? window.location.origin : 'https://your-blog.com'} \\
  --out ./my-hexo-blog

# 2. 启动 Webhook 监听 + 自动 hexo generate + 静态托管
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs serve \\
  --url ${typeof window !== 'undefined' ? window.location.origin : 'https://your-blog.com'} \\
  --out ./my-hexo-blog --port 4321 --secret YOUR_WEBHOOK_SECRET`}
                </pre>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
