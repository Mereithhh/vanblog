import { Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button, Input, Label, Modal, NativeSelect, Switch } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { api } from '@/lib/api';
import { parseTagTokens } from '@/lib/utils';

export interface ArticleMetaValues {
  title: string;
  category: string;
  tags: string[];
  cover: string;
  pathname: string;
  top: number;
  hidden: boolean;
  private: boolean;
  password: string;
}

export function MetaDialog({
  open,
  onOpenChange,
  values,
  categories,
  mode,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  values: ArticleMetaValues;
  categories: string[];
  mode: 'draft' | 'publish' | 'article';
  onSave: (next: ArticleMetaValues) => Promise<boolean>;
}) {
  const { t } = useAdminLocale();
  const [submitting, setSubmitting] = useState(false);
  const draft = mode === 'draft';
  const publish = mode === 'publish';
  const [form, setForm] = useState<ArticleMetaValues>(values);
  const [tagsText, setTagsText] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(values);
      setTagsText((values.tags || []).join(', '));
    }
  }, [open]);

  const handleCoverUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadImg(file, false);
      const url = res?.data?.src || res?.data?.url;
      if (url) {
        setForm((f) => ({ ...f, cover: url }));
        toast.success('题头图已上传');
      } else {
        toast.error(res?.message || '上传失败');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      toast.error(t('missingTitle'));
      return;
    }
    if (form.private && !form.password.trim()) {
      toast.error(t('postPassword'));
      return;
    }
    setSubmitting(true);
    try {
      const ok = await onSave({ ...form, title: form.title.trim(), tags: parseTagTokens(tagsText) });
      if (ok) onOpenChange(false);
    } catch {
      toast.error(t('saveFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(open) => {
        if (!submitting) onOpenChange(open);
      }}
      title={t(publish ? 'editorPublish' : 'editorMeta')}
      description={t(publish ? 'publishHint' : draft ? 'draftHint' : 'metaHint')}
      footer={
        <>
          {publish && (
            <span className="mr-auto text-xs font-medium">
              {t(form.private ? 'passwordProtected' : form.hidden ? 'unlisted' : 'publicPost')}
            </span>
          )}
          <Button variant="outline" disabled={submitting} onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button data-testid="meta-save-btn" disabled={submitting || uploading} onClick={handleSubmit}>
            {t(publish ? 'confirmPublish' : 'save')}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div>
          <Label>{t('editorTitle')}</Label>
          <Input
            data-testid="meta-title-input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>{t('categoryLabel')}</Label>
            <NativeSelect
              data-testid="meta-category-select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {Array.from(new Set([form.category, ...categories].filter(Boolean))).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
          </div>
          {!draft && (
            <div>
              <Label>{t('customPath')}</Label>
              <Input
                data-testid="meta-pathname-input"
                placeholder="vanblog-v2-guide"
                value={form.pathname}
                onChange={(e) => setForm({ ...form, pathname: e.target.value })}
              />
            </div>
          )}
        </div>
        <div>
          <Label>{t('tagLabel')}</Label>
          <Input
            data-testid="meta-tags-input"
            placeholder="AI, VanBlog，SQLite；GEO"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
        </div>
        {!draft && (
          <>
            <div>
              <Label>{t('coverUrl')}</Label>
              <div className="flex gap-2">
                <Input
                  data-testid="meta-cover-input"
                  placeholder="https://…"
                  value={form.cover}
                  onChange={(e) => setForm({ ...form, cover: e.target.value })}
                />
                <label className="inline-flex items-center gap-1 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted cursor-pointer shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  {t(uploading ? 'uploading' : 'upload')}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <Label>{t('pinPriority')}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.top}
                  onChange={(e) => setForm({ ...form, top: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="flex flex-col justify-end gap-2 pb-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs">{t('hiddenPost')}</span>
                  <Switch
                    aria-label={t('hiddenPost')}
                    data-testid="meta-hidden-switch"
                    checked={form.hidden}
                    onCheckedChange={(v) => setForm({ ...form, hidden: v })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs">{t('encryptPost')}</span>
                  <Switch
                    aria-label={t('encryptPost')}
                    data-testid="meta-private-switch"
                    checked={form.private}
                    onCheckedChange={(v) => setForm({ ...form, private: v })}
                  />
                </div>
              </div>
            </div>
            {form.private && (
              <div>
                <Label>{t('postPassword')}</Label>
                <Input
                  data-testid="meta-password-input"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t('postPassword')}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
