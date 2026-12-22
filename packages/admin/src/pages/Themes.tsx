import { Check, Download, ExternalLink, Moon, Plus, Sliders, Sun, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Modal,
  NativeSelect,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { ReadingDesign } from '@/components/ReadingDesign';
import { useStudio } from '@/lib/studio';
import { useAdminLocale } from '@/lib/i18n';

// Use local, content-hashed screenshots even on private or offline installations.
const previews = import.meta.glob<string>('../../../../docs/public/assets/themes/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const OFFICIAL_THEME_REGISTRY = 'https://vanblog.mereith.com/marketplace/themes.json';
const legacyThemes = new Set(['default', 'nordic-calm', 'midnight-ocean', 'fluid-glass']);

export default function ThemesPage() {
  const { msg } = useStudio();
  const { locale, t, localizeItem } = useAdminLocale();
  const [themes, setThemes] = useState<any[]>([]);
  const [marketThemes, setMarketThemes] = useState<any[]>([]);
  const [previewDark, setPreviewDark] = useState(() => document.documentElement.classList.contains('dark'));
  const categoryLabels: Record<string, string> = {
    all: t('all'),
    motion: msg('动态', '動態', 'Motion'),
    classic: msg('经典', '經典', 'Classic'),
    editorial: msg('杂志', '雜誌', 'Editorial'),
    minimal: msg('极简', '極簡', 'Minimal'),
    modern: msg('现代', '現代', 'Modern'),
    developer: msg('开发者', '開發者', 'Developer'),
    academic: msg('学术', '學術', 'Academic'),
  };
  const [category, setCategory] = useState('all');
  const [editing, setEditing] = useState<any>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [importJson, setImportJson] = useState('');
  const [importOverwrite, setImportOverwrite] = useState(true);
  const [importing, setImporting] = useState(false);

  const [editForm, setEditForm] = useState<any>({});
  const [createForm, setCreateForm] = useState({
    themeId: '',
    name: '',
    description: '',
    customCss: '',
  });

  const loadThemes = async () => {
    const res = await api.listThemes();
    setThemes(Array.isArray(res?.data) ? res.data : []);
  };

  const loadMarket = async () => {
    try {
      const res = await fetch(OFFICIAL_THEME_REGISTRY, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.themes)) setMarketThemes(json.themes);
      }
    } catch {
      // offline fallback handled below
    }
  };

  useEffect(() => {
    loadThemes();
  }, []);

  const installedIds = useMemo(() => new Set(themes.map((x) => x.themeId)), [themes]);
  const marketList = useMemo(() => {
    // A cached or older registry can omit themes bundled with this version.
    const listed = new Set(marketThemes.map(item => item.themeId));
    const source = [...marketThemes, ...themes.filter(item => item.builtin && !listed.has(item.themeId))];
    const base = source.filter(theme => !legacyThemes.has(theme.themeId));
    if (category === 'all') return base;
    return base.filter((x) => (x.manifest?.category || x.category || 'classic') === category);
  }, [marketThemes, themes, category]);

  const filteredInstalled = useMemo(() => {
    if (category === 'all') return themes;
    return themes.filter((x) => (x.manifest?.category || 'classic') === category);
  }, [themes, category]);

  const handleActivate = async (themeId: string) => {
    const res = await api.activateTheme(themeId);
    if (res?.statusCode === 200) {
      toast.success('主题已启用并触发前台增量渲染');
      loadThemes();
    } else {
      toast.error(res?.message || '切换失败');
    }
  };

  const openEdit = (theme: any) => {
    setEditing(theme);
    setEditForm({
      research: { ...theme.config },
      name: theme.name || '',
      description: theme.description || '',
      centeredLayout: Boolean(theme.config?.centeredLayout),
      codeTheme: theme.config?.codeTheme || 'default',
      accentColor: theme.config?.accentColor || '',
      fontFamily: theme.config?.fontFamily || '',
      rendererUrl: theme.config?.rendererUrl || '',
      customCss: theme.customCss || '',
      customHead: theme.customHead || '',
      customScript: theme.customScript || '',
    });
  };

  const handleSaveEdit = async () => {
    const cfg = editForm.research;
    const activeAd = ['sidebar', 'footer'].includes(cfg.adPosition);
    const validLink = (url: string) => {
      if (!/^(https?:\/\/|\/(?!\/))/i.test(url) || /[\\\s\u0000-\u001f]/.test(url)) return false;
      try {
        const value = new URL(url, location.origin);
        return !value.username && !value.password;
      } catch {
        return false;
      }
    };
    if (
      (activeAd &&
        (!String(cfg.adTitle || '').trim() ||
          !validLink(cfg.adLink) ||
          (cfg.adImage && !validLink(cfg.adImage)))) ||
      (cfg.widgetLink && !validLink(cfg.widgetLink))
    ) {
      toast.error(
        msg(
          '请检查广告文案和链接，支持 http(s) 或站内路径',
          '請檢查廣告文案與連結，支援 http(s) 或站內路徑',
          'Check the ad text and links. Use HTTP(S) or a site path.',
        ),
      );
      return;
    }
    const res = await api.updateTheme(editing.themeId, {
      name: editForm.name,
      description: editForm.description,
      config: {
        ...editForm.research,
        centeredLayout: editForm.centeredLayout,
        codeTheme: editForm.codeTheme,
        accentColor: editForm.accentColor,
        fontFamily: editForm.fontFamily,
        rendererUrl: editForm.rendererUrl,
      },
      customCss: editForm.customCss,
      customHead: editForm.customHead,
      customScript: editForm.customScript,
    });
    if (res?.statusCode === 200) {
      toast.success(msg('主题配置已保存', '主題設定已儲存', 'Theme saved'));
      setEditing(null);
      loadThemes();
    } else {
      toast.error(res?.message || '保存失败');
    }
  };

  const handleCreate = async () => {
    if (!createForm.themeId.trim() || !createForm.name.trim()) {
      toast.error('请填写主题 ID 和名称');
      return;
    }
    const res = await api.createTheme(createForm);
    if (res?.statusCode === 200) {
      toast.success('自定义主题创建成功');
      setCreateOpen(false);
      setCreateForm({ themeId: '', name: '', description: '', customCss: '' });
      loadThemes();
    } else {
      toast.error(res?.message || '创建失败');
    }
  };

  const handleImportPkg = async () => {
    setImporting(true);
    try {
      let body: any = { overwrite: importOverwrite };
      if (importJson.trim()) {
        body.package = JSON.parse(importJson);
      } else if (importUrl.trim()) {
        body.url = importUrl.trim();
      } else {
        toast.error('请粘贴 .vbtheme.json 内容或填写远程 URL');
        return;
      }
      const res = await api.importThemePackage(body);
      if (res?.statusCode === 200) {
        toast.success(`主题包 "${res.data?.name || res.data?.themeId}" 导入成功`);
        setImportOpen(false);
        setImportUrl('');
        setImportJson('');
        loadThemes();
      } else {
        toast.error(res?.message || '导入失败');
      }
    } catch (err: any) {
      toast.error(err?.message || 'JSON 解析或请求失败');
    } finally {
      setImporting(false);
    }
  };

  const handleExportPkg = async (themeId: string) => {
    const res = await api.exportThemePackage(themeId);
    if (res?.statusCode === 200 && res?.data) {
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${themeId}.vbtheme.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`已导出 ${themeId}.vbtheme.json`);
    }
  };

  const handleInstallMarket = async (item: any) => {
    const res = await api.createTheme({
      themeId: item.themeId,
      name: item.name,
      version: item.version || '2.0.0',
      author: item.author || 'Mereith',
      description: item.description || '',
      manifest: item.manifest || {},
      config: item.config || {},
      customCss: item.customCss || '',
    });
    if (res?.statusCode === 200) {
      toast.success('已从官方市场安装主题');
      loadThemes();
    } else {
      toast.error(res?.message || '安装失败');
    }
  };

  const officialUrl =
    locale === 'en'
      ? 'https://vanblog.mereith.com/en/marketplace/themes'
      : 'https://vanblog.mereith.com/marketplace/themes';

  const renderCard = (theme: any, isMarket = false) => {
    const loc = localizeItem(theme);
    const installed = installedIds.has(theme.themeId);
    const localMatch = themes.find((x) => x.themeId === theme.themeId);
    const screenshot = theme.builtin && previews[`../../../../docs/public/assets/themes/${theme.themeId}-${previewDark ? 'dark' : 'light'}.webp`];
    const bg = theme.manifest?.previewBg || '#f4f4f5';
    const cardBg = theme.manifest?.previewCard || '#ffffff';
    const accent = theme.manifest?.previewColor || '#18181b';

    return (
      <Card key={theme.themeId} className="overflow-hidden flex flex-col">
        {screenshot ? (
          <a
            href={legacyThemes.has(theme.themeId) ? screenshot : `${officialUrl}?preview=${encodeURIComponent(theme.themeId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block border-b border-border overflow-hidden focus-visible:ring-2 ring-inset"
          >
            <img
              data-theme-preview={theme.themeId}
              src={screenshot}
              alt={loc.name}
              loading="lazy"
              width={1440}
              height={900}
              className="w-full aspect-[16/10] object-cover object-top motion-safe:transition-transform motion-safe:hover:scale-[1.025]"
            />
          </a>
        ) : (
          <div
            className="h-20 px-4 py-3 flex flex-wrap items-center justify-between border-b border-border"
            style={{ background: bg }}
          >
            <div
              className="flex items-center gap-2 px-3 py-2 border"
              style={{
                background: cardBg,
                borderRadius: theme.themeId === 'swiss-brutalist' ? 0 : 10,
                borderColor: theme.themeId === 'swiss-brutalist' ? '#111' : 'rgba(128,128,128,0.2)',
                boxShadow: theme.themeId === 'swiss-brutalist' ? '3px 3px 0 #111' : 'none',
              }}
            >
              <span className="h-3 w-3 rounded-full" style={{ background: accent }} />
              <span className="h-1.5 w-12 rounded-full opacity-80" style={{ background: accent }} />
              <span className="h-1.5 w-8 rounded-full bg-zinc-400/50" />
            </div>
            {theme.manifest?.inspiration && (
              <Badge variant="secondary" className="text-[10px]">
                {theme.manifest.inspiration}
              </Badge>
            )}
          </div>
        )}

        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="min-w-0 break-words text-sm font-semibold">{loc.name}</h3>
              {localMatch?.active ? (
                <Badge variant="success">{t('active')}</Badge>
              ) : (
                <Badge variant="secondary">{theme.builtin ? t('builtin') : t('custom')}</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 min-h-[2.5rem]">
              {loc.description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 [overflow-wrap:anywhere] text-[11px] font-mono text-muted-foreground">
              <span>
                {theme.themeId} · {t('author')}: {theme.author || 'Mereith'} · v
                {theme.version || '2.0.0'}
              </span>
              {theme.manifest?.layout?.shell && (
                <Badge variant="secondary" className="text-[10px] font-mono">
                  shell:{theme.manifest.layout.shell}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
            {isMarket && !installed ? (
              <Button size="sm" onClick={() => handleInstallMarket(theme)}>
                {t('install')}
              </Button>
            ) : localMatch?.active ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                {t('enabled')}
              </span>
            ) : (
              <Button
                size="sm"
                variant="outline"
                data-activate-theme={theme.themeId}
                onClick={() => handleActivate(theme.themeId)}
              >
                {t('activateTheme')}
              </Button>
            )}

            <div className="flex flex-wrap items-center gap-1">
              {!isMarket && (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={msg('导出主题', '匯出主題', 'Export theme') + ' ' + loc.name}
                  title={msg('导出', '匯出', 'Export') + ' .vbtheme.json'}
                  onClick={() => handleExportPkg(theme.themeId)}
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
              )}
              {!isMarket && (
                <Button
                  size="sm"
                  variant="ghost"
                  data-edit-theme={theme.themeId}
                  onClick={() => openEdit(theme)}
                >
                  <Sliders className="h-3.5 w-3.5" />
                  {t('configure')}
                </Button>
              )}
              {!isMarket && !theme.builtin && (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={msg('删除主题', '刪除主題', 'Delete theme') + ' ' + loc.name}
                  onClick={async () => {
                    if (!window.confirm('确定删除该主题吗？')) return;
                    const res = await api.deleteTheme(theme.themeId);
                    if (res?.statusCode === 200) {
                      toast.success('已删除主题');
                      loadThemes();
                    } else toast.error(res?.message || '删除失败');
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('themes')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{t('themesHelp')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            data-testid="theme-preview-dark"
            aria-pressed={previewDark}
            onClick={() => setPreviewDark(dark => !dark)}
          >
            {previewDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {msg('暗色预览', '深色預覽', 'Dark previews')}
          </Button>
          <a
            href={officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t('openOfficialMarketplace')}
          </a>
          <Button
            size="sm"
            variant="outline"
            data-testid="import-theme-pkg-btn"
            onClick={() => setImportOpen(true)}
          >
            <Upload className="h-3.5 w-3.5" />
            {msg('导入主题包', '匯入主題包', 'Import theme package')}
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {t('newCustomTheme')}
          </Button>
        </div>
      </div>

      <Tabs
        defaultValue="installed"
        onValueChange={(v) => {
          if (v === 'marketplace' && marketThemes.length === 0) loadMarket();
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <TabsList>
            <TabsTrigger value="installed">
              {t('installedThemes')} ({themes.length})
            </TabsTrigger>
            <TabsTrigger value="marketplace">{t('themeMarketplace')}</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap gap-1">
            {Object.keys(categoryLabels).map(
              (cat) => (
                <Button
                  key={cat}
                  size="sm"
                  variant={category === cat ? 'default' : 'outline'}
                  className="h-7 px-2.5 text-xs capitalize"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {categoryLabels[cat]}
                </Button>
              ),
            )}
          </div>
        </div>

        <TabsContent value="installed">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredInstalled.map((th) => renderCard(th, false))}
          </div>
        </TabsContent>

        <TabsContent value="marketplace">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {marketList.map((th) => renderCard(th, true))}
          </div>
        </TabsContent>
      </Tabs>

      <Modal
        open={Boolean(editing)}
        onOpenChange={(v) => !v && setEditing(null)}
        title={
          msg('主题编辑器', '主題編輯器', 'Theme editor') +
          ' · ' +
          (editing ? localizeItem(editing).name : '')
        }
        maxWidth="max-w-6xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              {msg('取消', '取消', 'Cancel')}
            </Button>
            <Button onClick={handleSaveEdit} data-testid="save-theme">
              {editing?.active
                ? msg('保存并发布', '儲存並發佈', 'Save and publish')
                : msg('保存主题', '儲存主題', 'Save theme')}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {editing?.manifest?.layout?.shell === 'motion' && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editForm.research?.motion !== false}
                onChange={(event) => setEditForm({
                  ...editForm,
                  research: { ...editForm.research, motion: event.target.checked },
                })}
              />
              {msg('首页动效（跟随访客的减少动态效果设置）', '首頁動效（跟隨訪客的減少動態效果設定）', 'Homepage animation (respects reduced motion)')}
            </label>
          )}
          {editing && <ReadingDesign theme={editing} form={editForm} change={setEditForm} />}
          <details className="border-t pt-3">
            <summary className="cursor-pointer text-sm font-medium">
              {msg('高级设置与自定义代码', '進階設定和自訂程式碼', 'Advanced settings and code')}
            </summary>
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{msg('主题名称', '主題名稱', 'Theme name')}</Label>
                  <Input
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>{msg('代码高亮主题', '程式碼主題', 'Code theme')}</Label>
                  <NativeSelect
                    value={editForm.codeTheme || 'default'}
                    onChange={(e) => setEditForm({ ...editForm, codeTheme: e.target.value })}
                  >
                    <option value="default">Default</option>
                    <option value="github">GitHub</option>
                    <option value="atom-one-dark">Atom One Dark</option>
                    <option value="tokyo-night">Tokyo Night</option>
                  </NativeSelect>
                </div>
              </div>
              {editing?.manifest?.layout?.shell === 'academic' && (
                <fieldset className="space-y-3 border-y border-border py-4">
                  <legend className="px-1 font-medium">{localizeItem(editing).name}</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {editing.manifest.configSchema
                      ?.filter((field: any) =>
                        ['affiliation', 'publications', 'projects', 'cvUrl', 'scholarUrl'].includes(
                          field.key,
                        ),
                      )
                      .map((field: any) => (
                        <label key={field.key} className="grid gap-1 text-sm">
                          {locale === 'en'
                            ? field.labelEn
                            : locale === 'zh-TW'
                              ? field.labelTw
                              : field.label}
                          <Input
                            value={editForm.research?.[field.key] || ''}
                            placeholder={field.key.endsWith('Url') ? 'https://…' : ''}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                research: {
                                  ...editForm.research,
                                  [field.key]: e.target.value,
                                },
                              })
                            }
                          />
                        </label>
                      ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {locale === 'en'
                      ? 'Separate category names with commas. Other posts appear under Research notes.'
                      : locale === 'zh-TW'
                        ? '多個分類以逗號分隔，其餘文章列入研究筆記。'
                        : '多个分类用逗号分隔，其余文章列入研究笔记。'}
                  </p>
                </fieldset>
              )}
              <div>
                <Label>{msg('自定义主题 CSS', '自訂 CSS', 'Custom CSS')}</Label>
                <Textarea
                  rows={5}
                  className="font-mono text-xs"
                  value={editForm.customCss || ''}
                  onChange={(e) => setEditForm({ ...editForm, customCss: e.target.value })}
                />
              </div>
              <div>
                <Label>{msg('自定义 Head HTML', '自訂 Head HTML', 'Custom Head HTML')}</Label>
                <Textarea
                  rows={2}
                  className="font-mono text-xs"
                  value={editForm.customHead || ''}
                  onChange={(e) => setEditForm({ ...editForm, customHead: e.target.value })}
                />
              </div>
              <div>
                <Label>{msg('自定义 Script', '自訂 Script', 'Custom Script')}</Label>
                <Textarea
                  rows={2}
                  className="font-mono text-xs"
                  value={editForm.customScript || ''}
                  onChange={(e) => setEditForm({ ...editForm, customScript: e.target.value })}
                />
              </div>
            </div>
          </details>
        </div>
      </Modal>

      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t('newCustomTheme')}
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreate}>创建主题</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>Theme ID *</Label>
            <Input
              placeholder="my-studio-theme"
              value={createForm.themeId}
              onChange={(e) => setCreateForm({ ...createForm, themeId: e.target.value })}
            />
          </div>
          <div>
            <Label>主题名称 *</Label>
            <Input
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            />
          </div>
          <div>
            <Label>简介</Label>
            <Input
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            />
          </div>
          <div>
            <Label>自定义 CSS</Label>
            <Textarea
              rows={4}
              className="font-mono text-xs"
              value={createForm.customCss}
              onChange={(e) => setCreateForm({ ...createForm, customCss: e.target.value })}
            />
          </div>
        </div>
      </Modal>
      <Modal
        open={importOpen}
        onOpenChange={setImportOpen}
        title="导入 VanBlog 主题包 (.vbtheme.json)"
        description="支持粘贴 JSON 或输入远程 URL，可直接导入由 skills/vanblog-theme-dev 移植的 Hexo/自定义主题"
        footer={
          <>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              取消
            </Button>
            <Button
              data-testid="confirm-import-theme-btn"
              disabled={importing}
              onClick={handleImportPkg}
            >
              {importing ? '导入中…' : '确认导入'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>远程主题包 URL（可选）</Label>
            <Input
              placeholder="https://example.com/my-theme.vbtheme.json"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
            />
          </div>
          <div>
            <Label>或直接粘贴 .vbtheme.json 内容</Label>
            <Textarea
              data-testid="import-theme-json-input"
              rows={8}
              className="font-mono text-xs"
              placeholder='{"themeId":"my-fluid","name":"My Fluid","manifest":{"layout":{"shell":"fluid"}},"customCss":"..."}'
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-xs">若 themeId 已存在（非内置）则覆盖更新</span>
            <Switch checked={importOverwrite} onCheckedChange={setImportOverwrite} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
