import { Copy, Cpu, Download, Globe, Plus, RefreshCw, Shield, Sparkles, Trash2, Upload } from 'lucide-react';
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
  const [walineCfg, setWalineCfg] = useState<any>({});
  const [staticCfg, setStaticCfg] = useState<any>({});
  const [tokens, setTokens] = useState<any[]>([]);
  const [newTokenName, setNewTokenName] = useState('');
  const [collaborators, setCollaborators] = useState<any[]>([]);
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
                <div className="sm:col-span-2">
                  <Label>站点描述 (siteDesc)</Label>
                  <Input
                    value={siteInfo.siteDesc || ''}
                    onChange={(e) => setSiteInfo({ ...siteInfo, siteDesc: e.target.value })}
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
                <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <div className="text-xs font-medium">分类页默认展开全部分类</div>
                    <div className="text-[11px] text-muted-foreground">
                      开启后访问 /category 将自动展开每个分类下的文章列表
                    </div>
                  </div>
                  <Switch
                    checked={String(siteInfo.defaultExpandAllCategories) === 'true'}
                    onCheckedChange={(v) =>
                      setSiteInfo({ ...siteInfo, defaultExpandAllCategories: v ? 'true' : 'false' })
                    }
                  />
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
                    AI 写作模型配置（OpenAI 兼容）
                  </h2>
                  <Switch
                    checked={Boolean(aiCfg.enabled)}
                    onCheckedChange={(v) => setAiCfg({ ...aiCfg, enabled: v })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <Label>API Base URL</Label>
                    <Input
                      placeholder="https://api.openai.com/v1"
                      value={aiCfg.baseUrl || ''}
                      onChange={(e) => setAiCfg({ ...aiCfg, baseUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>模型名称 (Model)</Label>
                    <Input
                      placeholder="gpt-4o-mini / deepseek-chat"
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
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    disabled={testingAi}
                    onClick={async () => {
                      setTestingAi(true);
                      try {
                        const res = await api.testAiConnection({});
                        if (res?.data?.ok) toast.success('AI 接口连通正常');
                        else toast.error(res?.data?.message || res?.message || '连接失败');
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
                      if (res?.statusCode === 200) toast.success('AI 配置已保存');
                      else toast.error(res?.message || '保存失败');
                    }}
                  >
                    {t('save')}
                  </Button>
                </div>
              </Card>

              <Card data-testid="webmcp-status-card" className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4" />
                    <h3 className="text-sm font-semibold">
                      浏览器原生 WebMCP (`document.modelContext`)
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
                  <h3 className="text-sm font-semibold">服务端 MCP Server (`/api/mcp` · 23 Tools)</h3>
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
                <div>
                  <Label>SMTP Host</Label>
                  <Input
                    value={walineCfg.smtp?.host || ''}
                    onChange={(e) =>
                      setWalineCfg({
                        ...walineCfg,
                        smtp: { ...(walineCfg.smtp || {}), host: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <Label>博主通知邮箱 (authorEmail)</Label>
                  <Input
                    value={walineCfg.authorEmail || ''}
                    onChange={(e) => setWalineCfg({ ...walineCfg, authorEmail: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={async () => {
                    const res = await api.updateWalineConfig(walineCfg);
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
                {staticCfg.storageType === 's3' && (
                  <>
                    <div>
                      <Label>S3 Endpoint</Label>
                      <Input
                        value={staticCfg.s3Endpoint || ''}
                        onChange={(e) => setStaticCfg({ ...staticCfg, s3Endpoint: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>S3 Bucket</Label>
                      <Input
                        value={staticCfg.s3Bucket || ''}
                        onChange={(e) => setStaticCfg({ ...staticCfg, s3Bucket: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Access Key ID</Label>
                      <Input
                        value={staticCfg.s3AccessKeyId || ''}
                        onChange={(e) =>
                          setStaticCfg({ ...staticCfg, s3AccessKeyId: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label>Secret Access Key</Label>
                      <Input
                        type="password"
                        value={staticCfg.s3SecretAccessKey || ''}
                        onChange={(e) =>
                          setStaticCfg({ ...staticCfg, s3SecretAccessKey: e.target.value })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="flex justify-end">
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
                          await api.deleteToken(tk._id || tk.id);
                          setTokens((prev) => prev.filter((x) => (x._id || x.id) !== (tk._id || tk.id)));
                          toast.success('已删除 Token');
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
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">协作者管理</h2>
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
                          await api.deleteCollaborator(c.id);
                          setCollaborators((prev) => prev.filter((x) => x.id !== c.id));
                          toast.success('已移除协作者');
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
                    setHttpsRedirect(v);
                    await api.setHttpsConfig({ redirect: v });
                    toast.success('HTTPS 配置已更新');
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
                  GEO &amp; AI 爬虫策略 (`robots.txt` + `llms.txt`)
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

              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-semibold">增量静态渲染 (ISR)</h3>
                <div className="flex flex-wrap items-center gap-3">
                  <NativeSelect
                    className="w-48"
                    value={isrMode}
                    onChange={async (e) => {
                      setIsrMode(e.target.value);
                      await api.updateISRConfig({ mode: e.target.value });
                      toast.success('ISR 模式已更新');
                    }}
                  >
                    <option value="onDemand">按需实时渲染 (onDemand)</option>
                    <option value="delay">延时自动渲染 (delay)</option>
                  </NativeSelect>
                  <Button
                    variant="outline"
                    onClick={async () => {
                      await api.activeISR();
                      toast.success('已触发全站增量渲染');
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
