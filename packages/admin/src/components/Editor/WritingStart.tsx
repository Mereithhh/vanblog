import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Textarea } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { translator } from '@/lib/writingKit';
import { api } from '@/lib/api';
import { useStudio } from '@/lib/studio';

type Status = Awaited<ReturnType<typeof api.writingStatus>>['data'];

export function SiteUrlHint() {
  const { msg: m, manager } = useStudio();
  return (
    <div data-testid="writing-site-url" className="rounded-lg border p-3 text-sm leading-6">
      {m(
        '在线写作服务需要公网 HTTPS 网址。你可以先使用本地工具。',
        '線上寫作服務需要公開的 HTTPS 網址。你可以先使用本機工具。',
        'Online writing needs a public HTTPS URL. Local tools are available now.',
      )}
      {manager && (
        <Link
          className="underline ml-1"
          target="_blank"
          rel="noreferrer"
          to="/site/setting?tab=siteInfo"
        >
          {m('设置站点网址', '設定網站網址', 'Set site URL')}
        </Link>
      )}
    </div>
  );
}

export function WritingStart({
  status,
  title,
  insert,
}: {
  status: Status | null;
  title: string;
  insert: (topic: string, body: string) => Promise<boolean>;
}) {
  const { locale } = useAdminLocale();
  const m = translator(locale);
  const [topic, setTopic] = useState(title);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState('');
  const [trace, setTrace] = useState('');
  const own = status?.writing;
  const custom = status?.customGateway;
  const online = own || status?.community;
  async function generate() {
    if (!topic.trim() || busy || !online) return;
    setBusy(true);
    setWarning('');
    try {
      const r = own
        ? await api.polishWithAi({
            action: 'custom',
            content: topic.trim(),
            instruction: m(
              '为这个博客主题生成 Markdown 提纲。只输出 3 到 5 个二级标题，每个附一句写作提示，不编造事实。',
              '為這個部落格主題產生 Markdown 大綱。只輸出 3 到 5 個二級標題，每個附一句寫作提示，不編造事實。',
              'Outline this blog topic in Markdown. Return only 3–5 level-two headings, each with a writing prompt. Do not invent facts.',
            ),
          })
        : await api.communityEdit('outline', topic.trim());
      if (r.statusCode === 200 && r.data?.result?.trim()) {
        setDraft(r.data.result.trim());
        setTrace(own ? '' : r.data.trace || '');
      } else if (!own && !custom && ['budget', 'quota'].includes(r.data?.code))
        setWarning(
          m(
            '今天的额度已用完，新加坡时间零点恢复。可先使用下方模板。',
            '今天的額度已用完，新加坡時間零點恢復。可先使用下方範本。',
            'Daily allowance reached. Resets at midnight Singapore time. Try a template below.',
          ),
        );
      else throw Error();
    } catch {
      setWarning(
        m(
          '暂时生成不了提纲。可以换个主题重试，或从下方模板开始。',
          '暫時無法產生大綱。可換個主題重試，或從下方範本開始。',
          'Could not generate an outline. Try another topic or a template below.',
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 rounded-xl border bg-muted/30 p-4" data-testid="writing-start">
      <label htmlFor="writing-topic" className="text-base font-semibold">
        {m('第一篇想写什么？', '第一篇想寫什麼？', 'What would you like to write about?')}
      </label>
      {online ? (
        <>
          <Input
            id="writing-topic"
            data-testid="writing-topic"
            value={topic}
            maxLength={300}
            disabled={busy}
            onChange={(e) => {
              setTopic(e.target.value);
              setDraft('');
              setWarning('');
            }}
            placeholder={m(
              '例如，我为什么开始写博客',
              '例如，我為什麼開始寫部落格',
              'For example, why I started a blog',
            )}
          />
          <p className="text-xs leading-5 text-muted-foreground break-words">
            {own ? (
              m(
                '只将主题发送给你连接的写作模型。',
                '只將主題傳給你連接的寫作模型。',
                'Only your topic goes to your writing model.',
              )
            ) : custom ? (
              <>
                {m('主题将发给自定义服务', '主題將傳給自訂服務', 'Your topic goes to')}{' '}
                <b className="break-all">{custom}</b>{' '}
                {m(
                  '，模型和留存规则由该服务决定。',
                  '，模型與保留規則由該服務決定。',
                  'which determines the model and data retention.',
                )}
              </>
            ) : (
              m(
                '仅将主题发给 VanBlog AI，经 OpenRouter 由 DeepSeek Flash 处理。每次生成使用 1 次额度。',
                '僅將主題傳給 VanBlog AI，經 OpenRouter 由 DeepSeek Flash 處理。每次產生使用 1 次額度。',
                'Only your topic goes to VanBlog AI via OpenRouter and DeepSeek Flash. Uses one edit.',
              )
            )}
          </p>
          {draft && (
            <Textarea
              data-testid="outline-result"
              rows={8}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          )}
          <div className="flex flex-wrap gap-2">
            {draft && (
              <Button
                data-testid="outline-insert"
                disabled={busy || !draft.trim()}
                onClick={async () => {
                  if ((await insert(topic.trim(), draft.trim())) && trace)
                    void api.communityEdit('adopt', trace).catch(() => {});
                }}
              >
                {m('采用提纲', '採用大綱', 'Use outline')}
              </Button>
            )}
            <Button
              data-testid="outline-generate"
              variant={draft ? 'outline' : 'default'}
              disabled={busy || !topic.trim()}
              onClick={generate}
            >
              {busy
                ? m('正在生成…', '正在產生…', 'Generating…')
                : draft
                  ? m('重新生成', '重新產生', 'Regenerate')
                  : m('用 AI 生成提纲', '用 AI 產生大綱', 'Generate outline with AI')}
            </Button>
          </div>
          {warning && (
            <p role="alert" className="text-sm">
              {warning}
            </p>
          )}
        </>
      ) : status?.communityBlocked ? (
        <SiteUrlHint />
      ) : (
        <p className="text-sm">
          {m(
            '选择下方模板开始，或关闭这里直接写。',
            '選擇下方範本開始，或關閉這裡直接寫。',
            'Pick a template below or close this panel to start writing.',
          )}
        </p>
      )}
    </section>
  );
}
