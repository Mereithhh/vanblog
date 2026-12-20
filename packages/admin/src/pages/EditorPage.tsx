import { ArrowLeft, Gauge, History, Save, Send, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { DualModeEditor } from '@/components/Editor/DualModeEditor';
import { GeoAuditPanel } from '@/components/Editor/GeoAuditPanel';
import { InlineAiDrawer } from '@/components/Editor/InlineAiBar';
import { ArticleMetaValues, MetaDialog } from '@/components/Editor/MetaDialog';
import { outlines, translator } from '@/lib/writingKit';
import { RevisionSheet } from '@/components/Editor/RevisionSheet';
import { WritingMenu } from '@/components/Editor/WritingMenu';
import { useWritingBackup } from '@/components/Editor/useWritingBackup';
import { FeedbackButton } from '@/components/Layout/StudioHelp';
import { Button, Modal, Drawer, NativeSelect } from '@/components/ui';
import { api } from '@/lib/api';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useAdminLocale } from '@/lib/i18n';
import { formatDate, isSaveShortcut } from '@/lib/utils';

export default function EditorPage({
  userId,
  version,
  isDemo,
}: {
  userId: string | number;
  version: string;
  isDemo?: boolean;
}) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t, locale } = useAdminLocale();
  const tr = translator(locale);

  const id = searchParams.get('id') || '';
  const kind = searchParams.get('type');
  const type = kind === 'about' ? 'about' : kind === 'draft' || !id ? 'draft' : 'article';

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
  const backup = useWritingBackup(
    `vanblog.writing.${userId}.${type}.${id || 'new'}`,
    meta.private,
    {
      title,
      content,
    },
  );
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const saveLock = useRef(false);
  const replaceSelection = useRef<(result: string) => boolean>(null);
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

        const response =
          type === 'about'
            ? await api.getAbout()
            : !id
              ? { statusCode: 200, data: {} }
              : type === 'draft'
                ? await api.getDraftById(id)
                : await api.getArticleById(id);
        if (!active) return;
        if (response.statusCode !== 200 || !response.data) throw new Error(t('loadFailed'));
        const data = response.data;
        const original = {
          title: type === 'about' ? t('about') : data.title || '',
          content: data.content || '',
        };
        setTitle(original.title);
        const outline = searchParams.get('outline');
        const starter =
          !id && type === 'draft' && outline !== null
            ? outlines(locale)[Number(outline)]
            : undefined;
        setContent(starter?.body ?? original.content);
        setMeta({
          title: original.title,
          category: data.category || '默认分类',
          tags: Array.isArray(data.tags) ? data.tags : [],
          cover: data.cover || '',
          pathname: data.pathname || '',
          editors: data.editors || [],
          series: data.series || '',
          chapter: Number(data.chapter) || 0,
          authorUrl: data.authorUrl || '',
          disableComments: !!data.disableComments,
          top: Number(data.top) || 0,
          hidden: Boolean(data.hidden),
          private: Boolean(data.private),
          password: data.password || '',
        });
        backup.loaded(original, Boolean(data.private));
      } catch {
        if (active) setLoadFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    boot();
    return () => {
      active = false;
    };
  }, [type, id]);

  useEffect(() => {
    const show = () => {
      if (!backup.saved || backup.pending) return;
      setAiSelectedText('');
      setAiPresetAction('polish');
      setAiPresetInstruction('');
      setAiOpen(true);
    };
    window.addEventListener('vanblog:writing-kit', show);
    return () => window.removeEventListener('vanblog:writing-kit', show);
  }, [backup.saved, backup.pending]);

  const requestedTools = useRef(searchParams.get('tools') === '1');
  useEffect(() => {
    if (requestedTools.current && backup.saved && !backup.pending && !id && !content) {
      requestedTools.current = false;
      setAiPresetAction('outline');
      setAiOpen(true);
    }
  }, [backup.saved, backup.pending, id, content]);

  const requestedPublish = useRef(searchParams.get('publish') === '1');
  useEffect(() => {
    if (requestedPublish.current && type === 'draft' && id && backup.saved && !backup.pending) {
      if (isDemo) return;
      requestedPublish.current = false;
      setPublishOpen(true);
    }
  }, [backup.saved, backup.pending, type, id]);

  const canSave = !loading && !loadFailed && !backup.pending && !saving;
  const save = async (publish?: ArticleMetaValues) => {
    if (!canSave || saveLock.current) return false;
    const fields = publish || { ...meta, title };
    if (type !== 'about' && !fields.title.trim()) {
      toast.error(t('missingTitle'));
      return false;
    }
    if (publish && !content.trim()) {
      toast.error(
        tr('请先写入正文再发布', '請先寫入正文再發佈', 'Write some content before publishing.'),
      );
      return false;
    }
    let createdId: number | undefined;
    saveLock.current = true;
    setSaving(true);
    try {
      const text = { title: fields.title, content };
      const draft = {
        ...text,
        editors: fields.editors,
        series: fields.series,
        chapter: fields.chapter,
        authorUrl: fields.authorUrl,
        disableComments: fields.disableComments,
        category: fields.category,
        tags: fields.tags,
      };
      const article = {
        ...fields,
        content,
        password: fields.private ? fields.password : undefined,
      };
      const response =
        type === 'about'
          ? await api.updateAbout({ content })
          : type === 'article'
            ? await api.updateArticle(id, article)
            : id
              ? await api.updateDraft(id, draft)
              : await api.createDraft(draft);
      if (response.statusCode !== 200 || (type === 'draft' && !id && !response.data?.id)) {
        toast.error(response.message || t('saveFailed'));
        return false;
      }
      backup.markSaved(text);
      if (publish) {
        setTitle(fields.title);
        setMeta(fields);
        if (!id) createdId = response.data.id;
        const res = await api.publishDraft(id || createdId!, article);
        if (res.statusCode !== 200) {
          if (createdId) navigate('/editor?type=draft&id=' + createdId, { replace: true });
          toast.error(res.message || t('publishFailed'));
          return false;
        }
        toast.success(t('published'));
        navigate('/article');
      } else {
        toast.success(
          t(type === 'about' ? 'aboutSaved' : type === 'draft' ? 'draftSaved' : 'articleSaved'),
        );
        if (type === 'draft' && !id)
          navigate(
            '/editor?type=draft&id=' +
              response.data.id +
              (searchParams.get('tools') === '1' ? '&tools=1' : ''),
            { replace: true },
          );
      }
      return true;
    } catch {
      if (createdId) navigate('/editor?type=draft&id=' + createdId, { replace: true });
      toast.error(t(publish ? 'publishFailed' : 'saveFailed'));
      return false;
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSaveShortcut(event)) return;
      event.preventDefault();
      if (!document.querySelector('[role="dialog"]')) void save();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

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

  const handleApplyAi = async (result: string, isSelection: boolean, local = false) => {
    const replace = replaceSelection.current;
    // Auto-record pre-polish revision snapshot for safety
    if (!local && (type === 'article' || type === 'draft') && id) {
      await api
        .createRevision({
          targetType: type,
          targetId: Number(id),
          title,
          content,
          category: meta.category,
          tags: meta.tags,
          summary: `AI 润色前自动备份 (${aiPresetAction})`,
        })
        .catch(() => {});
    }
    if (isSelection) {
      if (!replace?.(result)) {
        toast.error(t('selectionChanged'));
        return false;
      }
    } else setContent(result);
    setAiSelectedText('');
    toast.success(
      local
        ? tr('已应用，记得保存', '已套用，記得儲存', 'Applied. Remember to save.')
        : t('aiApplied'),
    );
    return true;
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

  return (
    <div className="vb-writing flex h-full min-h-0 flex-col bg-card">
      <header className="vb-editor-header flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0"
            title={t('editorBack')}
            aria-label={t('editorBack')}
            onClick={() => {
              if (
                !backup.dirty ||
                window.confirm(t(backup.failed ? 'leaveFailed' : 'leaveEditor'))
              ) {
                navigate(type === 'draft' ? '/draft' : '/article');
              }
            }}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <span className="vb-doc-type text-xs text-muted-foreground">
            {t(type === 'about' ? 'about' : type === 'draft' ? 'draftType' : 'articleType')}
          </span>
          <input
            data-testid="editor-title-input"
            aria-label={t('editorTitle')}
            value={title}
            disabled={type === 'about' || !backup.saved || (!id && saving)}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('editorTitle')}
            className="vb-title min-w-0 flex-1 rounded-md border border-transparent! bg-transparent px-2 py-1 font-semibold outline-none hover:bg-muted/50 focus:border-border"
          />
        </div>
        <div className="vb-editor-actions flex items-center gap-1">
          {type !== 'about' && (
            <>
              <Button
                size="sm"
                variant="ghost"
                title={t('editorAiPolish')}
                data-testid="editor-ai-btn"
                onClick={() => {
                  setAiSelectedText('');
                  setAiPresetAction('polish');
                  setAiPresetInstruction('');
                  setAiOpen(true);
                }}
              >
                <Sparkles className="size-4" />
                {t('editorAiPolish')}
              </Button>
              <Button
                size="sm"
                variant={geoOpen ? 'secondary' : 'ghost'}
                title={t('editorGeoAudit')}
                aria-label={t('editorGeoAudit')}
                data-testid="editor-geo-btn"
                onClick={() => setGeoOpen((v) => !v)}
              >
                <Gauge className="size-4" />
                <span>{t('editorGeoAudit')}</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={t('editorRevisions')}
                title={t('editorRevisions')}
                data-testid="editor-revision-btn"
                disabled={!id}
                onClick={() => setRevOpen(true)}
              >
                <History className="size-4" />
                <span>{t('editorRevisions')}</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                title={t('editorMeta')}
                aria-label={t('editorMeta')}
                disabled={!canSave}
                data-testid="editor-meta-btn"
                onClick={() => setMetaOpen(true)}
              >
                <SlidersHorizontal className="size-4" />
                <span>{t('editorMeta')}</span>
              </Button>
            </>
          )}
          <WritingMenu
            showTemplates={type !== 'about'}
            onImport={setContent}
            onExport={handleExportMd}
            onTemplate={() => setTplOpen(true)}
          />
          {type === 'draft' && (
            <Button
              size="sm"
              variant="outline"
              data-testid="editor-publish-draft-btn"
              disabled={!canSave}
              onClick={() => {
                if (isDemo) {
                  toast.info(t('demoPrivacy'));
                  return;
                }
                setPublishOpen(true);
              }}
            >
              <Send className="size-4" />
              {t('editorPublish')}
            </Button>
          )}
        </div>
        <Button
          size="sm"
          data-testid="editor-save-btn"
          className="vb-save shrink-0"
          disabled={!canSave}
          onClick={() => save()}
        >
          <Save className="size-4" />
          {saving ? t('saving') : t('save')}
        </Button>
      </header>

      {searchParams.get('tools') === '1' && !!content.trim() && (
        <div className="flex items-center flex-wrap gap-1 px-3 py-1 border-b bg-muted/40 text-xs">
          <span className="mr-auto">
            {tr('选中一段文字即可润色', '選取一段文字即可潤飾', 'Select a passage to polish it')}
          </span>
          {['summary', 'tags'].map((action) => (
            <Button
              key={action}
              size="sm"
              variant="ghost"
              data-testid={'writing-' + action}
              onClick={() => {
                setAiSelectedText('');
                setAiPresetAction(action);
                setAiPresetInstruction('');
                setAiOpen(true);
              }}
            >
              {action === 'summary'
                ? tr('生成摘要', '產生摘要', 'Suggest summary')
                : tr('推荐标签', '推薦標籤', 'Suggest tags')}
            </Button>
          ))}
        </div>
      )}
      {/* Main Editor + Optional GEO Sidebar */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {loading ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            正在加载编辑器…
          </div>
        ) : loadFailed ? (
          <div role="alert" className="m-auto text-sm">
            {t('loadFailed')}
          </div>
        ) : (
          <DualModeEditor
            initialPreview={searchParams.get('preview') === '1'}
            status={t(saving ? 'saving' : backup.status)}
            disabled={saving && !id}
            feedback={<FeedbackButton editor version={version} />}
            value={content}
            onChange={setContent}
            onSelectionAi={(sel, action, replace) => {
              replaceSelection.current = replace;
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

        {geoOpen &&
          type !== 'about' &&
          (compact ? (
            <Drawer open onOpenChange={setGeoOpen} title={t('editorGeoAudit')} width="max-w-md">
              {auditPanel}
            </Drawer>
          ) : (
            auditPanel
          ))}
      </div>

      {backup.pending && (
        <Modal
          open
          onOpenChange={(open) => {
            if (!open) navigate(type === 'draft' ? '/draft' : '/article');
          }}
          title={t('restoreLocal')}
          description={t('restoreDescription')}
          footer={
            <>
              <Button
                variant="outline"
                data-testid="discard-local"
                onClick={() => backup.resolve(false)}
              >
                {t('discardLocal')}
              </Button>
              <Button
                data-testid="restore-local"
                onClick={() => {
                  setTitle(backup.pending.title);
                  setContent(backup.pending.content);
                  backup.resolve(true);
                }}
              >
                {t('restoreCopy')}
              </Button>
            </>
          }
        >
          {backup.candidates.length > 1 ? (
            <NativeSelect
              aria-label={t('restoreLocal')}
              value={backup.pending.key}
              onChange={(e) => backup.choose(e.target.value)}
            >
              {backup.candidates.map((copy, index) => (
                <option key={copy.key} value={copy.key}>
                  #{index + 1} · {formatDate(copy.at)} · {copy.title}
                </option>
              ))}
            </NativeSelect>
          ) : (
            <div className="text-xs text-muted-foreground">{formatDate(backup.pending.at)}</div>
          )}
          <div className="my-2 font-semibold break-words">{backup.pending.title}</div>
          <pre className="max-h-60 overflow-auto whitespace-pre-wrap text-sm">
            {backup.pending.content}
          </pre>
        </Modal>
      )}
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
        onOutline={async (topic, body) => {
          if (content.trim() || !canSave) return false;
          if (!title.trim()) setTitle(topic);
          return handleApplyAi(body, false, true);
        }}
        onTags={(tags) => {
          setSuggestedTags(tags);
          setMetaOpen(true);
        }}
        onAppend={(res) => {
          setContent((c) => `${c}\n\n${res}`);
          toast.success(tr('已追加到文末', '已附加到文末', 'Appended to the end.'));
        }}
      />

      {(type === 'article' || type === 'draft') && id && (
        <RevisionSheet
          open={revOpen}
          onOpenChange={setRevOpen}
          targetType={type}
          targetId={id}
          onRestored={(restored) => {
            setTitle(restored.title);
            setContent(restored.content);
            setMeta((previous) => ({
              ...previous,
              title: restored.title,
              category: restored.category ?? previous.category,
              tags: restored.tags ?? previous.tags,
            }));
            backup.markSaved({ title: restored.title, content: restored.content });
          }}
        />
      )}

      <MetaDialog
        open={metaOpen || publishOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSuggestedTags([]);
            setMetaOpen(false);
            setPublishOpen(false);
          }
        }}
        mode={publishOpen ? 'publish' : type === 'draft' ? 'draft' : 'article'}
        values={{ ...meta, title, tags: Array.from(new Set([...meta.tags, ...suggestedTags])) }}
        categories={categories}
        onSave={async (next) => {
          if (publishOpen) return save(next);
          if (id) {
            const res =
              type === 'article'
                ? await api.updateArticle(id, {
                    ...next,
                    password: next.private ? next.password : undefined,
                  })
                : await api.updateDraft(id, {
                    title: next.title,
                    category: next.category,
                    tags: next.tags,
                    editors: next.editors,
                    series: next.series,
                    chapter: next.chapter,
                    authorUrl: next.authorUrl,
                    disableComments: next.disableComments,
                  });
            if (res.statusCode !== 200) {
              toast.error(res.message || t('saveFailed'));
              return false;
            }
            backup.updateTitle(next.title);
            toast.success(t('metaSaved'));
          }
          setTitle(next.title);
          setMeta(next);
          return true;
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
                  if (
                    content.replace('<!-- more -->', '').trim() &&
                    !window.confirm(t('confirmTemplate'))
                  )
                    return;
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
