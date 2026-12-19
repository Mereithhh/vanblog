import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, PenLine } from 'lucide-react';
import { Button } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { outlines, translator } from '@/lib/writingKit';

export function LocalStart({ onClose, demo }: { onClose?: () => void; demo: boolean }) {
  const { locale } = useAdminLocale();
  const tr = translator(locale);
  const navigate = useNavigate();
  const editing = useLocation().pathname.startsWith('/editor');
  const [index, setIndex] = useState(0);
  const choices = outlines(locale);
  const start = () => {
    onClose?.();
    if (editing) window.dispatchEvent(new CustomEvent('vanblog:writing-kit'));
    else navigate('/editor?type=draft&outline=' + index);
  };
  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6" data-testid="local-start">
      <section className="mx-auto max-w-xl space-y-5 sm:pt-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-primary">
            {tr('本地写作工具', '本機寫作工具', 'Local writing tools')}
          </div>
          <h2 className="text-xl font-semibold tracking-tight">
            {editing
              ? tr('看看这篇文章还能改哪里', '看看這篇文章還能改哪裡', 'Review your current draft')
              : tr('今天想写点什么？', '今天想寫點什麼？', 'What would you like to write?')}
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">
            {tr(
              '不用配置 AI。选个提纲开始写，或在编辑器里检查标题、链接和图片说明。',
              '不用設定 AI。選個大綱開始寫，或在編輯器裡檢查標題、連結和圖片說明。',
              'No AI setup needed. Start with an outline or check headings, links and image descriptions in the editor.',
            )}
          </p>
        </div>
        {!editing && (
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap gap-2">
              {choices.map((choice, i) => (
                <Button
                  key={i}
                  size="sm"
                  aria-pressed={index === i}
                  variant={index === i ? 'default' : 'outline'}
                  onClick={() => setIndex(i)}
                >
                  {choice.name}
                </Button>
              ))}
            </div>
            <ol className="mt-4 space-y-2.5 text-sm">
              {choices[index].body
                .trim()
                .split('\n\n')
                .map((s, i) => (
                  <li key={i}>
                    <span className="mr-3 tabular-nums text-muted-foreground">{i + 1}.</span>
                    {s.slice(3)}
                  </li>
                ))}
            </ol>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={start} data-testid="start-outline">
            <PenLine className="size-4" />
            {editing
              ? tr('打开写作助手', '開啟寫作助手', 'Open writing tools')
              : tr('用这个提纲写作', '用這個大綱寫作', 'Use this outline')}
          </Button>
          {!editing && (
            <Button
              variant="outline"
              onClick={() => {
                onClose?.();
                navigate('/draft');
              }}
            >
              <BookOpen className="size-4" />
              {tr('继续写草稿', '繼續寫草稿', 'Resume a draft')}
            </Button>
          )}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          {demo
            ? tr(
                '演示站不调用模型。保存的草稿其他访客也能看到，请勿填写隐私内容。',
                '展示站不呼叫模型。儲存的草稿其他訪客也能看到，請勿填寫隱私內容。',
                'The demo does not call a model. Saved drafts are shared. Keep personal details out.',
              )
            : tr(
                '想让 AI 改稿？在编辑器里复制写作指令，用常用的聊天工具改完再贴回来对比。连接模型后，也可以直接在这里对话。',
                '想讓 AI 改稿？在編輯器裡複製寫作指令，用常用的聊天工具改完再貼回來比較。連接模型後，也可以直接在這裡對話。',
                'Copy a prompt in the editor and paste the revision back from your usual chat app. Connect a model to chat here directly.',
              )}
        </p>
        {!demo && (
          <a
            className="inline-flex items-center gap-1 text-sm text-primary"
            href="/admin/site/setting?tab=ai"
            target="_blank"
            rel="noreferrer"
          >
            {tr('连接 AI 服务', '連接 AI 服務', 'Connect an AI service')}
            <ArrowRight className="size-3.5" />
          </a>
        )}
      </section>
    </div>
  );
}
