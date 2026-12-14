import {
  ArrowLeft,
  BookTemplate,
  Download,
  Gauge,
  History,
  Save,
  Send,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { DualModeEditor } from '@/components/Editor/DualModeEditor';
import { GeoAuditPanel } from '@/components/Editor/GeoAuditPanel';
import { InlineAiDrawer } from '@/components/Editor/InlineAiBar';
import { ArticleMetaValues, MetaDialog } from '@/components/Editor/MetaDialog';
import { RevisionSheet } from '@/components/Editor/RevisionSheet';
import { Badge, Button, Input, Modal, Drawer } from '@/components/ui';
import { api } from '@/lib/api';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useAdminLocale } from '@/lib/i18n';
import { countMarkdownWords, isSaveShortcut } from '@/lib/utils';

export default function EditorPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useAdminLocale();

  const type = (searchParams.get('type') || 'article') as 'article' | 'draft' | 'about';
  const id = searchParams.get('id') || '';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [meta, setMeta] = useState<ArticleMetaValues>({
    title: '',
    category: '默认分类',
    tags: [],
    cover: '',
    pathname: '',
    top: 0,
    hidden: false,
    private: false,
    password: '',
  });
  const [categories, setCategories] = useState<string[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);

  const compact = useMediaQuery('(max-width: 79.999rem)');
  const [geoOpen, setGeoOpen] = useState(false);
  const [revOpen, setRevOpen] = useState(false);
  const [metaOpen, setMetaOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiSelectedText, setAiSelectedText] = useState('');
  const [aiPresetAction, setAiPresetAction] = useState('polish');
  const [aiPresetInstruction, setAiPresetInstruction] = useState('');

  useEffect(() => {
    let active = true;
    const boot = async () => {
      setLoading(true);
      try {
        const [catRes, tplRes] = await Promise.all([
          api.getCategories(false).catch(() => ({ data: [] })),
          api.listTemplates().catch(() => ({ data: [] })),
        ]);
        if (active) {
          setCategories(Array.isArray(catRes?.data) ? catRes.data : []);
          setTemplates(Array.isArray(tplRes?.data) ? tplRes.data : []);
        }

        if (type === 'about') {
          const res = await api.getAbout();
          if (active) {
            if (res?.statusCode && res.statusCode !== 200) toast.error(res.message || '加载关于页失败');
            setTitle('关于');
            setContent(res?.data?.content || '');
          }
        } else if (type === 'draft' && id) {
          const res = await api.getDraftById(id);
          const d = res?.data;
          if (active && d) {
            setTitle(d.title || '');
            setContent(d.content || '');
            setMeta({
              title: d.title || '',
              category: d.category || '默认分类',
              tags: Array.isArray(d.tags) ? d.tags : [],
              cover: d.cover || '',
              pathname: d.pathname || '',
              top: Number(d.top) || 0,
              hidden: Boolean(d.hidden),
              private: Boolean(d.private),
              password: d.password || '',
            });
          } else if (active && res?.statusCode && res.statusCode !== 200) {
            toast.error(res.message || '加载草稿失败');
          }
        } else if (id) {
          const res = await api.getArticleById(id);
          const a = res?.data;
          if (active && a) {
            setTitle(a.title || '');
            setContent(a.content || '');
            setMeta({
              title: a.title || '',
              category: a.category || '默认分类',
              tags: Array.isArray(a.tags) ? a.tags : [],
              cover: a.cover || '',
              pathname: a.pathname || '',
              top: Number(a.top) || 0,
              hidden: Boolean(a.hidden),
              private: Boolean(a.private),
              password: a.password || '',
            });
          } else if (active && res?.statusCode && res.statusCode !== 200) {
            toast.error(res.message || '加载文章失败');
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    boot();
    return () => {
      active = false;
    };
  }, [type, id]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      if (type === 'about') {
        const res = await api.updateAbout({ content });
        if (res?.statusCode === 200) toast.success('关于页已保存');
        else toast.error(res?.message || '保存失败');
      } else if (type === 'draft' && id) {
        const res = await api.updateDraft(id, {
          title: title || meta.title,
          content,
          category: meta.category,
          tags: meta.tags,
          cover: meta.cover,
          pathname: meta.pathname,
        });
        if (res?.statusCode === 200) toast.success('草稿已保存');
        else toast.error(res?.message || '保存失败');
      } else if (id) {
        const res = await api.updateArticle(id, {
          title: title || meta.title,
          content,
          category: meta.category,
          tags: meta.tags,
          cover: meta.cover,
          pathname: meta.pathname,
          top: meta.top,
          hidden: meta.hidden,
          private: meta.private,
          ...(meta.private ? { password: meta.password } : {}),
        });
        if (res?.statusCode === 200) toast.success('文章已保存');
        else toast.error(res?.message || '保存失败');
      }
    } finally {
      setSaving(false);
    }
  }, [type, id, title, content, meta]);

  // Global Ctrl/Cmd+S save shortcut (does NOT intercept arrow/backspace keys in inputs!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSaveShortcut(e)) {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  const handlePublishDraft = async () => {
    if (type !== 'draft' || !id) return;
    await handleSave();
    const res = await api.publishDraft(id, {
      title: title || meta.title,
      content,
      category: meta.category,
      tags: meta.tags,
      cover: meta.cover,
      pathname: meta.pathname,
    });
    if (res?.statusCode === 200) {
      toast.success('草稿已发布为正式文章');
      navigate('/article');
    } else {
      toast.error(res?.message || '发布失败');
    }
  };

  const handleExportMd = () => {
    const fm = [
      '---',
      `title: ${JSON.stringify(title || 'untitled')}`,
      `category: ${JSON.stringify(meta.category)}`,
      `tags: [${meta.tags.map((x) => JSON.stringify(x)).join(', ')}]`,
      ...(meta.cover ? [`cover: ${JSON.stringify(meta.cover)}`] : []),
      ...(meta.pathname ? [`pathname: ${JSON.stringify(meta.pathname)}`] : []),
      '---',
      '',
      content,
    ].join('\n');
    const blob = new Blob([fm], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meta.pathname || title || 'post'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyAi = async (result: string, isSelection: boolean) => {
    // Auto-record pre-polish revision snapshot for safety
    if ((type === 'article' || type === 'draft') && id) {
      await api
        .createRevision({
          targetType: type,
          targetId: Number(id),
          title,
          content,
          summary: `AI 润色前自动备份 (${aiPresetAction})`,
        })
        .catch(() => {});
    }
    if (isSelection && aiSelectedText && content.includes(aiSelectedText)) {
      setContent(content.replace(aiSelectedText, result));
    } else {
      setContent(result);
    }
    setAiSelectedText('');
    toast.success('已应用 AI 内容（已自动保存历史快照）');
  };

  const auditPanel = (
    <GeoAuditPanel
      title={title}
      content={content}
      tags={meta.tags}
      cover={meta.cover}
      pathname={meta.pathname}
      onTriggerAi={(action, instruction) => {
        setAiSelectedText('');
        setAiPresetAction(action);
        setAiPresetInstruction(instruction || '');
        setAiOpen(true);
      }}
    />
  );

  const wordCount = countMarkdownWords(content);

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {/* Minimal Studio Top Bar */}
      <header className="vb-editor-header flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
        <div className="flex items-center gap-2 min-w-[220px] flex-1">
          <Button
            size="sm"
            variant="ghost"
            className="shrink-0"
            onClick={() => navigate(type === 'draft' ? '/draft' : '/article')}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t('editorBack')}</span>
          </Button>
          <Badge variant="secondary" className="shrink-0">
            {type === 'draft' ? '草稿' : type === 'about' ? '关于' : '文章'}
          </Badge>
          <Input
            data-testid="editor-title-input"
            value={title}
            disabled={type === 'about'}
            onChange={(e) => {
              setTitle(e.target.value);
              setMeta((m) => ({ ...m, title: e.target.value }));
            }}
            placeholder="输入文章标题…"
            className="flex-1 min-w-0 max-w-md border-transparent bg-transparent font-semibold text-sm hover:border-border focus-visible:border-border h-8"
          />
          <span className="hidden xl:inline shrink-0 text-xs text-muted-foreground tabular-nums">
            {wordCount} 字
          </span>
        </div>

        <div className="vb-editor-actions flex flex-wrap items-center gap-1.5">
          {type !== 'about' && (
            <>
              <Button
                size="sm"
                variant="outline"
                data-testid="editor-ai-btn"
                onClick={() => {
                  setAiSelectedText('');
                  setAiPresetAction('polish');
                  setAiPresetInstruction('');
                  setAiOpen(true);
                }}
              >
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                <span>{t('editorAiPolish')}</span>
              </Button>
              <Button
                size="sm"
                variant={geoOpen ? 'secondary' : 'outline'}
                aria-label={t('editorGeoAudit')}
                data-testid="editor-geo-btn"
                onClick={() => setGeoOpen((v) => !v)}
              >
                <Gauge className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('editorGeoAudit')}</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                aria-label={t('editorRevisions')}
                data-testid="editor-revision-btn"
                onClick={() => setRevOpen(true)}
              >
                <History className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{t('editorRevisions')}</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                aria-label={t('editorMeta')}
                data-testid="editor-meta-btn"
                onClick={() => setMetaOpen(true)}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{t('editorMeta')}</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                title="套用文章模板"
                onClick={() => setTplOpen(true)}
              >
                <BookTemplate className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" title={t('editorExportMd')} onClick={handleExportMd}>
                <Download className="h-3.5 w-3.5" />
              </Button>
            </>
          )}

          {type === 'draft' && (
            <Button
              size="sm"
              variant="secondary"
              data-testid="editor-publish-draft-btn"
              onClick={handlePublishDraft}
            >
              <Send className="h-3.5 w-3.5" />
              {t('editorPublish')}
            </Button>
          )}

          <Button
            size="sm"
            data-testid="editor-save-btn"
            disabled={saving}
            onClick={handleSave}
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? '…' : t('save')}<span className="hidden xl:inline">⌘S</span>
          </Button>
        </div>
      </header>

      {/* Main Editor + Optional GEO Sidebar */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {loading ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            正在加载编辑器…
          </div>
        ) : (
          <DualModeEditor
            value={content}
            onChange={setContent}
            onSelectionAi={(sel, action) => {
              setAiSelectedText(sel);
              setAiPresetAction(action);
              setAiPresetInstruction('');
              setAiOpen(true);
            }}
            onSlashAi={(action, instruction) => {
              setAiSelectedText('');
              setAiPresetAction(action);
              setAiPresetInstruction(instruction || '');
              setAiOpen(true);
            }}
          />
        )}

        {geoOpen && type !== 'about' && (compact ? (
          <Drawer open onOpenChange={setGeoOpen} title={t('editorGeoAudit')} width="max-w-md">
            {auditPanel}
          </Drawer>
        ) : auditPanel)}
      </div>

      {/* Drawers & Modals */}
      <InlineAiDrawer
        open={aiOpen}
        onOpenChange={setAiOpen}
        title={title}
        sourceText={content}
        selectedText={aiSelectedText}
        presetAction={aiPresetAction}
        presetInstruction={aiPresetInstruction}
        targetType={type}
        targetId={id}
        onApply={handleApplyAi}
        onAppend={(res) => {
          setContent((c) => `${c}\n\n${res}`);
          toast.success('已追加到文末');
        }}
      />

      {(type === 'article' || type === 'draft') && id && (
        <RevisionSheet
          open={revOpen}
          onOpenChange={setRevOpen}
          targetType={type}
          targetId={id}
          onRestored={(restored) => {
            if (restored.title !== undefined) setTitle(restored.title);
            if (restored.content !== undefined) setContent(restored.content);
          }}
        />
      )}

      <MetaDialog
        open={metaOpen}
        onOpenChange={setMetaOpen}
        values={{ ...meta, title }}
        categories={categories}
        onSave={async (next) => {
          if (type === 'article' && id) {
            const res = await api.updateArticle(id, {
              title: next.title,
              category: next.category,
              tags: next.tags,
              cover: next.cover,
              pathname: next.pathname,
              top: next.top,
              hidden: next.hidden,
              private: next.private,
              ...(next.private ? { password: next.password } : {}),
            });
            if (res?.statusCode === 200) {
              setTitle(next.title);
              setMeta(next);
              toast.success('文章信息已保存');
            } else {
              toast.error(res?.message || '保存失败');
            }
          } else if (type === 'draft' && id) {
            const res = await api.updateDraft(id, {
              title: next.title,
              category: next.category,
              tags: next.tags,
              cover: next.cover,
              pathname: next.pathname,
            });
            if (res?.statusCode === 200) {
              setTitle(next.title);
              setMeta(next);
              toast.success('草稿信息已保存');
            } else {
              toast.error(res?.message || '保存失败');
            }
          } else {
            setTitle(next.title);
            setMeta(next);
          }
        }}
      />

      <Modal
        open={tplOpen}
        onOpenChange={setTplOpen}
        title="从文章模板套用"
        description="选择模板快速填充正文骨架"
      >
        <div className="space-y-2">
          {templates.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              暂无模板，可在「文章模板」页面创建
            </div>
          ) : (
            templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setContent(tpl.content || '');
                  if (tpl.category) setMeta((m) => ({ ...m, category: tpl.category }));
                  setTplOpen(false);
                  toast.success(`已套用模板：${tpl.name}`);
                }}
                className="w-full rounded-lg border border-border p-3 text-left hover:bg-muted transition cursor-pointer"
              >
                <div className="text-sm font-medium">{tpl.name}</div>
                <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                  {tpl.description || tpl.content}
                </div>
              </button>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
