import { ExternalLink, Plus, Sliders, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Modal,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { detectRobot, WebhookFields } from '@/components/WebhookFields';
import { NotificationTestButton } from '@/components/NotificationTestButton';
import { useAdminLocale } from '@/lib/i18n';

const OFFICIAL_PLUGIN_REGISTRY = 'https://vanblog.mereith.com/marketplace/plugins.json';

export default function PluginsPage() {
  const { locale, t, localizeItem, localizeFieldLabel } = useAdminLocale();
  const [plugins, setPlugins] = useState<any[]>([]);
  const [marketPlugins, setMarketPlugins] = useState<any[]>([]);
  const [category, setCategory] = useState('all');
  const [editing, setEditing] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const [editConfig, setEditConfig] = useState<Record<string, any>>({});
  const [editConfigRaw, setEditConfigRaw] = useState('{}');
  const [editScript, setEditScript] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    pluginId: '',
    name: '',
    description: '',
    hooks: '',
    script: '',
    articleBottomHtml: '',
  });

  const loadPlugins = async () => {
    const res = await api.listPlugins();
    setPlugins(Array.isArray(res?.data) ? res.data : []);
  };

  const loadMarket = async () => {
    try {
      const res = await fetch(OFFICIAL_PLUGIN_REGISTRY, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.plugins)) setMarketPlugins(json.plugins);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadPlugins();
  }, []);

  const installedIds = useMemo(() => new Set(plugins.map((p) => p.pluginId)), [plugins]);
  const filteredInstalled = useMemo(() => {
    if (category === 'all') return plugins;
    return plugins.filter((p) => (p.manifest?.category || 'ops') === category);
  }, [plugins, category]);

  const marketList = useMemo(() => {
    const base = marketPlugins.length > 0 ? marketPlugins : plugins.filter((p) => p.builtin);
    if (category === 'all') return base;
    return base.filter((p) => (p.manifest?.category || p.category || 'ops') === category);
  }, [marketPlugins, plugins, category]);

  const handleToggle = async (plugin: any, enabled: boolean) => {
    const res = await api.updatePlugin(plugin.pluginId, { enabled });
    if (res?.statusCode === 200) {
      toast.success(`${enabled ? t('enabled') : t('disabled')}: ${localizeItem(plugin).name}`);
      loadPlugins();
    } else {
      toast.error(res?.message || '操作失败');
    }
  };

  const openEdit = (plugin: any) => {
    setEditing(plugin);
    const cfg = { ...(plugin.config || {}) };
    setEditConfig(cfg);
    setEditConfigRaw(JSON.stringify(cfg, null, 2));
    setEditScript(plugin.script || '');
  };

  const isNotifier = editing?.pluginId === 'vanblog-webhook-notifier';
  const handleSaveEdit = async (enable = false) => {
    let configPayload = editConfig;
    const hasSchema = Array.isArray(editing?.manifest?.configSchema) && editing.manifest.configSchema.length > 0;
    if (!hasSchema) {
      try {
        configPayload = editConfigRaw.trim() ? JSON.parse(editConfigRaw) : {};
      } catch {
        toast.error('配置 JSON 格式无效，请检查语法');
        return false;
      }
    }
    const res = await api.updatePlugin(editing.pluginId, {
      ...(enable ? { enabled: true } : {}),
      config: configPayload,
      script: editScript,
    });
    if (res?.statusCode === 200) {
      toast.success(enable ? t('alertsSaved') : t('configSaved'));
      if (enable) openEdit(res.data);
      else setEditing(null);
      setPlugins((current) => current.map((p) => p.pluginId === editing.pluginId ? res.data : p));
      return true;
    }
    toast.error(res?.message || t('saveFailed'));
    return false;
  };

  const handleInstallCustom = async () => {
    if (!createForm.pluginId.trim() || !createForm.name.trim()) {
      toast.error('请填写插件 ID 和名称');
      return;
    }
    const hooks = createForm.hooks
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await api.installPlugin({
      pluginId: createForm.pluginId.trim(),
      name: createForm.name.trim(),
      description: createForm.description,
      enabled: true,
      manifest: {
        hooks,
        articleBottomHtml: createForm.articleBottomHtml,
      },
      script: createForm.script,
    });
    if (res?.statusCode === 200) {
      toast.success('自定义插件安装成功');
      setCreateOpen(false);
      loadPlugins();
    } else {
      toast.error(res?.message || '安装失败');
    }
  };

  const officialUrl =
    locale === 'en'
      ? 'https://vanblog.mereith.com/en/marketplace/plugins'
      : 'https://vanblog.mereith.com/marketplace/plugins';

  const renderCard = (plugin: any, isMarket = false) => {
    const loc = localizeItem(plugin);
    const installed = installedIds.has(plugin.pluginId);
    const localMatch = plugins.find((p) => p.pluginId === plugin.pluginId);

    return (
      <Card key={plugin.pluginId} className="p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-semibold truncate">{loc.name}</div>
              <div className="flex flex-wrap gap-1">
                <Badge variant={plugin.builtin ? 'secondary' : 'outline'}>
                  {plugin.builtin ? t('builtin') : t('custom')}
                </Badge>
                {plugin.manifest?.category && (
                  <Badge variant="outline" className="capitalize">
                    {plugin.manifest.category}
                  </Badge>
                )}
              </div>
            </div>
            {!isMarket && (
              <Switch
                data-toggle-plugin={plugin.pluginId}
                checked={Boolean(plugin.enabled)}
                onCheckedChange={(v) => handleToggle(plugin, v)}
              />
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-2.5 line-clamp-2 min-h-[2.5rem]">
            {loc.description}
          </p>
          <div className="mt-2 text-[11px] font-mono text-muted-foreground">
            {plugin.pluginId} · {t('author')}: {plugin.author || 'Mereith'}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center justify-between pt-2 border-t border-border">
          {isMarket ? (
            installed ? (
              <Badge variant={localMatch?.enabled ? 'success' : 'secondary'}>
                {localMatch?.enabled ? t('enabled') : t('installed')}
              </Badge>
            ) : (
              <Button
                size="sm"
                onClick={async () => {
                  const res = await api.installPlugin({ ...plugin, enabled: true });
                  if (res?.statusCode === 200) {
                    toast.success('已从官方市场安装插件');
                    loadPlugins();
                  } else {
                    toast.error(res?.message || '安装失败');
                  }
                }}
              >
                {t('install')}
              </Button>
            )
          ) : (
            <Button size="sm" variant="ghost" onClick={() => openEdit(plugin)}>
              <Sliders className="h-3.5 w-3.5" />
              {t('configure')}
            </Button>
          )}

          {!isMarket && plugin.pluginId === 'vanblog-webhook-notifier' ? (
            <NotificationTestButton channel="plugin" disabled={!plugin.enabled} />
          ) : !isMarket && !plugin.builtin ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                if (!window.confirm('确定卸载该自定义插件吗？')) return;
                const res = await api.deletePlugin(plugin.pluginId);
                if (res?.statusCode === 200) {
                  toast.success('已卸载');
                  loadPlugins();
                } else {
                  toast.error(res?.message || '卸载失败');
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5 text-red-500" />
            </Button>
          ) : (
            <span className="text-[11px] text-muted-foreground">v{plugin.version || '1.1.0'}</span>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('plugins')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t('pluginsHelp')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t('openOfficialMarketplace')}
          </a>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {t('installCustomPlugin')}
          </Button>
        </div>
      </div>

      <Tabs
        defaultValue="installed"
        onValueChange={(v) => {
          if (v === 'marketplace' && marketPlugins.length === 0) loadMarket();
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <TabsList>
            <TabsTrigger value="installed">
              {t('installedPlugins')} ({plugins.length})
            </TabsTrigger>
            <TabsTrigger value="marketplace">{t('pluginMarketplace')}</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap gap-1">
            {['all', 'reading', 'seo', 'interaction', 'ai', 'ops'].map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={category === cat ? 'default' : 'outline'}
                className="h-7 px-2.5 text-xs capitalize"
                onClick={() => setCategory(cat)}
              >
                {cat === 'all' ? t('all') : cat}
              </Button>
            ))}
          </div>
        </div>

        <TabsContent value="installed">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredInstalled.map((p) => renderCard(p, false))}
          </div>
        </TabsContent>

        <TabsContent value="marketplace">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {marketList.map((p) => renderCard(p, true))}
          </div>
        </TabsContent>
      </Tabs>

      <Modal
        open={Boolean(editing)}
        onOpenChange={(v) => !v && !testing && setEditing(null)}
        title={`${t('configure')} · ${editing ? localizeItem(editing).name : ''}`}
        footer={
          <>
            <Button
              variant="outline"
              size={isNotifier ? 'sm' : 'default'}
              disabled={testing}
              onClick={() => setEditing(null)}
            >
              {t('cancel')}
            </Button>
            <Button
              variant={isNotifier ? 'outline' : 'default'}
              size={isNotifier ? 'sm' : 'default'}
              disabled={testing}
              onClick={() => handleSaveEdit()}
            >
              {t(isNotifier && !editing.enabled ? 'saveOnly' : 'saveAndApply')}
            </Button>
            {isNotifier && (
              <NotificationTestButton
                channel="plugin"
                label={t(editing.enabled ? 'saveTest' : 'enableSaveTest')}
                disabled={
                  !detectRobot(editConfig.webhookUrl) ||
                  (editConfig.notifyOnArticle === false && editConfig.notifyOnComment === false)
                }
                beforeTest={() => {
                  setTesting(true);
                  return handleSaveEdit(true);
                }}
                onTestEnd={(sent) => {
                  setTesting(false);
                  if (sent) setEditing(null);
                }}
              />
            )}
          </>
        }
      >
        <fieldset disabled={testing} className="space-y-3 min-w-0">
          {isNotifier && (
            <WebhookFields
              config={editConfig}
              saved={editing.config}
              onChange={setEditConfig}
              plugin
            />
          )}
          {Array.isArray(editing?.manifest?.configSchema) &&
          editing.manifest.configSchema.length > 0 ? (
            editing.manifest.configSchema.filter((field: any) => !isNotifier || !field.key.startsWith('webhook')).map((field: any) => (
              <div key={field.key}>
                {field.type === 'boolean' ? (
                  <div className="flex items-center justify-between py-1">
                    <span className="text-xs font-medium">{localizeFieldLabel(field)}</span>
                    <Switch
                      checked={Boolean(editConfig[field.key] ?? field.default)}
                      onCheckedChange={(v) => setEditConfig({ ...editConfig, [field.key]: v })}
                    />
                  </div>
                ) : (
                  <>
                    <Label>{localizeFieldLabel(field)}</Label>
                    <Input
                      type={field.type === 'number' ? 'number' : 'text'}
                      value={editConfig[field.key] ?? field.default ?? ''}
                      onChange={(e) =>
                        setEditConfig({
                          ...editConfig,
                          [field.key]:
                            field.type === 'number' ? Number(e.target.value) : e.target.value,
                        })
                      }
                    />
                  </>
                )}
              </div>
            ))
          ) : (
            <div>
              <Label>配置 JSON</Label>
              <Textarea
                rows={6}
                className="font-mono text-xs"
                value={editConfigRaw}
                onChange={(e) => setEditConfigRaw(e.target.value)}
              />
            </div>
          )}
          {editing && !editing.builtin && (
            <div>
              <Label>服务端钩子脚本 (JS)</Label>
              <Textarea
                rows={5}
                className="font-mono text-xs"
                value={editScript}
                onChange={(e) => setEditScript(e.target.value)}
              />
            </div>
          )}
        </fieldset>
      </Modal>

      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t('installCustomPlugin')}
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button onClick={handleInstallCustom}>安装插件</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>Plugin ID *</Label>
            <Input
              placeholder="my-plugin"
              value={createForm.pluginId}
              onChange={(e) => setCreateForm({ ...createForm, pluginId: e.target.value })}
            />
          </div>
          <div>
            <Label>插件名称 *</Label>
            <Input
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            />
          </div>
          <div>
            <Label>描述</Label>
            <Input
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            />
          </div>
          <div>
            <Label>订阅钩子（逗号分隔）</Label>
            <Input
              placeholder="afterCreateArticle, afterComment"
              value={createForm.hooks}
              onChange={(e) => setCreateForm({ ...createForm, hooks: e.target.value })}
            />
          </div>
          <div>
            <Label>钩子脚本 (JS)</Label>
            <Textarea
              rows={4}
              className="font-mono text-xs"
              value={createForm.script}
              onChange={(e) => setCreateForm({ ...createForm, script: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
