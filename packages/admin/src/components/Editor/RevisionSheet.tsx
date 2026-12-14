import { History, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Drawer, Modal } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';

export function RevisionSheet({
  open,
  onOpenChange,
  targetType,
  targetId,
  onRestored,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType: 'article' | 'draft';
  targetId: number | string;
  onRestored: (restored: { title: string; content: string; category?: string; tags?: string[] }) => void;
}) {
  const { t } = useAdminLocale();
  const [preview, setPreview] = useState<any>(null);
  const [restoring, setRestoring] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      const res = await api.listRevisions(targetType, targetId);
      setItems(Array.isArray(res?.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open, targetId]);

  const handleRestore = async (rev: any) => {
    setRestoring(true);
    try {
      const res = await api.restoreRevision(rev.id);
      if (res?.statusCode === 200) {
        toast.success('已恢复到历史版本');
        onRestored({
          title: res.data?.title ?? rev.title,
          content: res.data?.content ?? rev.content,
          category: res.data?.category,
          tags: res.data?.tags,
        });
        setPreview(null);
        onOpenChange(false);
      } else {
        toast.error(res?.message || t('restoreError'));
      }
    } catch {
      toast.error(t('restoreError'));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="flex items-center gap-2">
          <History className="h-4 w-4" />
          历史版本管理
        </span>
      }
    >
      <div data-testid="revision-drawer" className="space-y-3">
        {loading ? (
          <div className="py-10 text-center text-xs text-muted-foreground">加载中...</div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground">
            暂无历史快照（每次 AI 润色或手动保存快照会自动记录）
          </div>
        ) : (
          items.map((rev) => (
            <div
              key={rev.id}
              data-revision-id={rev.id}
              className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant="secondary">#{rev.id}</Badge>
                  <span className="text-xs font-medium truncate">{rev.summary || '历史快照'}</span>
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0">
                  {formatDate(rev.createdAt)}
                </span>
              </div>
              <pre className="max-h-28 overflow-hidden rounded-lg bg-card border border-border p-2.5 text-[11px] text-muted-foreground whitespace-pre-wrap">
                {String(rev.content || '').slice(0, 260)}
              </pre>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  data-testid={`restore-revision-${rev.id}`}
                  onClick={() => setPreview(rev)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t('previewRevision')}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
      {preview && (
        <Modal
          open
          onOpenChange={(value) => {
            if (!value && !restoring) setPreview(null);
          }}
          title={preview.title || t('editorRevisions')}
          description={t('restoreWarning')}
          footer={
            <>
              <Button variant="outline" disabled={restoring} onClick={() => setPreview(null)}>
                {t('cancel')}
              </Button>
              <Button
                data-testid="confirm-restore"
                disabled={restoring}
                onClick={() => handleRestore(preview)}
              >
                {t('confirmRestore')}
              </Button>
            </>
          }
        >
          <pre className="whitespace-pre-wrap break-words text-sm">{preview.content}</pre>
        </Modal>
      )}
    </Drawer>
  );
}
