import { CheckCircle2, CircleAlert, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Badge, Button } from '@/components/ui';
import { auditArticleGeo } from '@/lib/geoAudit';
import { useAdminLocale } from '@/lib/i18n';

export function GeoAuditPanel({
  title,
  content,
  tags,
  cover,
  pathname,
  onTriggerAi,
}: {
  title: string;
  content: string;
  tags: string[];
  cover?: string;
  pathname?: string;
  onTriggerAi: (action: string, instruction?: string) => void;
}) {
  const { locale, t } = useAdminLocale();
  const report = useMemo(
    () => auditArticleGeo({ title, content, tags, cover, pathname }),
    [title, content, tags, cover, pathname],
  );
  const isEn = locale === 'en';

  return (
    <div
      data-testid="geo-audit-panel"
      className="flex flex-col bg-card w-full shrink-0 xl:h-full xl:border-l xl:border-border xl:p-4 xl:overflow-y-auto xl:overscroll-contain xl:w-80"
    >
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div>
          <div className="text-sm font-semibold">{t('editorGeoAudit')}</div>
          <div className="text-[11px] text-muted-foreground">
            {isEn ? 'Check headings, links and post details' : '看看标题、链接和文章信息是否齐全'}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span data-testid="geo-score" className="text-xl font-bold tabular-nums">
            {report.score}
          </span>
          <Badge
            variant={
              report.grade === 'A' ? 'success' : report.grade === 'B' ? 'warning' : 'danger'
            }
          >
            {report.grade}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 my-3">
        <div className="rounded-lg border border-border bg-muted/40 p-2.5">
          <div className="text-[11px] text-muted-foreground">{isEn ? 'Words' : '字数'}</div>
          <div className="text-base font-semibold tabular-nums">{report.wordCount}</div>
        </div>
        <div className="rounded-lg border border-border bg-muted/40 p-2.5">
          <div className="text-[11px] text-muted-foreground">{isEn ? 'Headings' : '章节数'}</div>
          <div className="text-base font-semibold tabular-nums">{report.headingCount}</div>
        </div>
      </div>

      <div className="space-y-2 flex-1">
        {report.items.map((item) => (
          <div
            key={item.id}
            data-geo-item={item.id}
            data-geo-passed={String(item.passed)}
            className="flex items-start gap-2 rounded-lg border border-border p-2.5 text-xs"
          >
            {item.passed ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            ) : (
              <CircleAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <div className="font-medium text-foreground">
                {isEn ? item.labelEn : item.labelZh}
              </div>
              {!item.passed && (
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {isEn ? item.tipEn : item.tipZh}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 mt-3 border-t border-border space-y-1.5">
        <div className="text-[11px] font-semibold text-muted-foreground">
          {isEn ? 'Ask AI for help' : '请 AI 帮忙修改'}
        </div>
        <Button
          size="sm"
          variant="outline"
          className="w-full justify-start"
          onClick={() => onTriggerAi('summary')}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {isEn ? 'Draft an introduction' : '写一段导语'}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="w-full justify-start"
          onClick={() =>
            onTriggerAi(
              'custom',
              '请基于文章内容追加一段 ## FAQ 小节（包含 3 个 ### 常见问答），方便 AI 引擎提取 FAQPage Schema。',
            )
          }
        >
          <Sparkles className="h-3.5 w-3.5" />
          {isEn ? 'Generate FAQ Section' : 'AI 补充 FAQ 问答块'}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="w-full justify-start"
          onClick={() => onTriggerAi('tags')}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {isEn ? 'Suggest Semantic Tags' : 'AI 推荐语义标签'}
        </Button>
      </div>
    </div>
  );
}
