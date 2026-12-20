import { useMemo } from 'react';
import { Check, Image, Link2, ListTree } from 'lucide-react';
import { Button } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { inspectWriting, outlines, translator } from '@/lib/writingKit';
import { countMarkdownWords } from '@/lib/utils';

export function WritingReview({
  source,
  onInsert,
}: {
  source: string;
  onInsert: (next: string) => void;
}) {
  const { locale } = useAdminLocale();
  const tr = translator(locale);
  const report = useMemo(() => inspectWriting(source), [source]);
  const labels = {
    image: tr('图片缺少说明', '圖片缺少說明', 'Missing image description'),
    link: tr('链接地址未填完整', '連結網址未填完整', 'Incomplete link'),
    heading: tr('标题层级有跳跃', '標題層級有跳躍', 'Skipped heading level'),
  };
  const icons = { image: Image, link: Link2, heading: ListTree };
  return (
    <section data-testid="writing-report" className="space-y-4">
      {source.trim() ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">
              {tr('发布前检查', '發佈前檢查', 'Before publishing')}
            </h3>
            <span className="text-xs text-muted-foreground">
              {countMarkdownWords(source)} {tr('字', '字', 'words')} · {report.headings}{' '}
              {tr('个标题', '個標題', 'headings')}
            </span>
          </div>
          <div className="rounded-xl border bg-muted/25 p-4 space-y-3 text-sm">
            {report.issues.slice(0, 8).map(({ kind, text }, i) => {
              const Icon = icons[kind];
              return (
                <div className="flex items-start gap-2" key={i}>
                  <Icon className="size-4 shrink-0 mt-0.5 text-amber-600" />
                  <div className="min-w-0">
                    <div>{labels[kind]}</div>
                    <div className="truncate text-xs text-muted-foreground">{text}</div>
                  </div>
                </div>
              );
            })}
            {report.issues.length > 8 && <p>+{report.issues.length - 8}</p>}
            {!report.issues.length && (
              <p className="flex gap-2">
                <Check className="size-4 shrink-0 text-emerald-600" />
                {tr(
                  '标题层级连续，没有发现空链接或缺少说明的图片。',
                  '標題層級連續，沒有發現空連結或缺少說明的圖片。',
                  'No skipped heading levels, empty links or missing image descriptions found.',
                )}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">
              {tr('首页摘要', '首頁摘要', 'Homepage excerpt')}
            </h3>
            <p className="text-xs leading-5 text-muted-foreground">
              {tr(
                '默认自动截取开头。用 more 标记可以指定摘要结束的位置。',
                '預設自動擷取開頭。使用 more 標記可以指定摘要結束的位置。',
                'The opening is used automatically. Add a more marker to choose where the excerpt ends.',
              )}
            </p>
            {report.excerpt.trim() && (
              <p className="line-clamp-4 break-words border-l-2 border-blue-500 pl-3 text-sm leading-6">
                {report.excerpt.slice(0, 500)}
              </p>
            )}
            {report.suggested && (
              <Button
                size="sm"
                variant="outline"
                data-testid="use-lead"
                onClick={() => onInsert(report.suggested)}
              >
                {tr(
                  '在第一段后插入 more',
                  '在第一段後插入 more',
                  'End excerpt after paragraph one',
                )}
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <h3 className="font-medium">
            {tr('选个提纲开始写', '選個大綱開始寫', 'Choose an outline')}
          </h3>
          {outlines(locale).map(({ name, body }) => (
            <button
              key={name}
              type="button"
              className="block w-full text-left cursor-pointer rounded-xl border bg-card p-4 hover:bg-muted"
              onClick={() => onInsert(body)}
            >
              <div className="font-medium text-sm">{name}</div>
              <div className="mt-1 text-xs leading-5 text-muted-foreground">
                {body.trim().replace(/## /g, '').split('\n\n').join(' · ')}
              </div>
            </button>
          ))}
        </>
      )}
    </section>
  );
}
