import { useEffect, useState } from 'react';
import { ArrowRight, Plug, Sparkles } from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import { AiConnection } from '@/components/Agent/AiConnection';
import { AgentProvider } from '@/lib/agentContext';
import { api } from '@/lib/api';
import { useStudio } from '@/lib/studio';

export function SetupAI({ finish }: { finish: () => void }) {
  const { msg: m, locale } = useStudio();
  const [status, setStatus] = useState<Awaited<ReturnType<typeof api.writingStatus>>['data']>();
  const [config, setConfig] = useState<Awaited<ReturnType<typeof api.getAiSetting>>['data']>();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState('');
  const [warning, setWarning] = useState('');
  const [busy, setBusy] = useState<'edit' | 'connect' | null>(null);
  const sample = m(
    '今天我又去了一次河边散步，发现河边的柳树已经开始发芽了。',
    '今天我又去了一次河邊散步，發現河邊的柳樹已經開始發芽了。',
    'Today I went for another walk by the river and noticed that the willow trees by the river had begun to bud.',
  );
  const example = m(
    '今天沿河散步时，我发现柳树发芽了。',
    '今天沿河散步時，我發現柳樹發芽了。',
    'On my walk along the river today, I noticed fresh buds on the willows.',
  );
  const own = status?.editing;
  const needsHttps = !own && status?.communityBlocked === 'origin';
  const online = own || (status?.community && !needsHttps);
  useEffect(() => {
    if (open) {
      setStatus(undefined);
      return;
    }
    let active = true;
    api
      .writingStatus()
      .then((r) => {
        if (active) setStatus(r.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);
  useEffect(() => {
    setResult('');
    setWarning('');
  }, [locale, open]);
  async function revise() {
    if (!online || busy) return;
    setBusy('edit');
    setWarning('');
    setResult('');
    try {
      const r = own
        ? await api.polishWithAi({ content: sample, action: 'concise' })
        : await api.communityEdit('concise', sample);
      if (r.statusCode === 200 && r.data?.result) setResult(r.data.result);
      else if (!own && !status?.customGateway && ['quota', 'budget'].includes(r.data?.code || ''))
        setWarning(
          m(
            '今天的额度已用完，新加坡时间零点恢复。',
            '今天的額度已用完，新加坡時間零點恢復。',
            'Daily allowance reached. Resets at midnight Singapore time.',
          ),
        );
      else if (r.data?.code === 'origin')
        setWarning(
          m(
            '需要可公开访问的 HTTPS 域名。你仍可以先写文章。',
            '需要公開的 HTTPS 網域。你仍可先寫文章。',
            'A public HTTPS domain is required. You can start writing now.',
          ),
        );
      else throw Error();
    } catch {
      setWarning(
        m(
          '暂时无法生成。可以稍后在编辑器重试。',
          '暫時無法產生。可以稍後在編輯器重試。',
          'No revision available right now. Try again in the editor.',
        ),
      );
    } finally {
      setBusy(null);
    }
  }
  async function connect() {
    setBusy('connect');
    try {
      const r = await api.getAiSetting();
      if (!r.data || r.statusCode !== 200) throw Error();
      setConfig(r.data);
      setOpen(true);
    } catch {
      setWarning(
        m(
          '无法读取模型设置，请稍后在后台重试。',
          '無法讀取模型設定，請稍後在後台重試。',
          'Cannot load settings. Try again from the dashboard.',
        ),
      );
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      <p className="vb-setup-note">
        {m(
          '在编辑器里选中一段文字，试试精简或润色。看过修改再决定是否采用。',
          '在編輯器選取一段文字，試試精簡或潤飾。看過修改再決定是否採用。',
          'Select a passage to shorten or polish it. Compare the changes before accepting.',
        )}
      </p>
      <div className="rounded-xl border overflow-hidden text-sm leading-6">
        <div className="bg-muted/50 p-3">
          <strong className="text-xs block text-muted-foreground">
            {m('原文', '原文', 'Original')}
          </strong>
          {sample}
        </div>
        <div className="p-3 bg-emerald-500/5" aria-live="polite">
          <strong className="text-xs block text-emerald-700 dark:text-emerald-400">
            {result
              ? m('这次的修改', '這次的修改', 'Your revision')
              : m('精简示例 · 本地预览', '精簡範例 · 本機預覽', 'Shorter version · Local example')}
          </strong>
          {result || example}
        </div>
      </div>
      {needsHttps && (
        <p className="text-xs leading-5 text-muted-foreground mt-4">
          {m(
            '在线写作服务需要公网 HTTPS 网址。你可以先写文章，之后在站点设置里更新网址，或连接自己的模型。',
            '線上寫作服務需要公開的 HTTPS 網址。你可以先寫文章，之後在網站設定更新網址，或連接自己的模型。',
            'Online writing needs a public HTTPS address. Start writing now and update the URL in site settings later, or connect your own model.',
          )}
        </p>
      )}
      {online && (
        <>
          <p className="text-xs leading-5 text-muted-foreground mt-4">
            {own ? (
              m(
                '点击后只将上面的例句发送给你配置的模型。',
                '點擊後只將上方例句傳給你的模型。',
                'Only the sample sentence goes to your model when you click.',
              )
            ) : status?.customGateway ? (
              <>
                {m('仅将例句发给自定义服务', '僅將例句傳給自訂服務', 'Only the sample goes to')}{' '}
                <b className="break-all">{status.customGateway}</b>
                {locale === 'en' ? '. ' : '。'}
                {m(
                  '模型和数据保留规则由该服务决定。',
                  '模型與資料保留規則由該服務決定。',
                  'Its provider controls the model and data retention.',
                )}
              </>
            ) : (
              m(
                '点击后只把例句发给 VanBlog AI，经 OpenRouter 由 DeepSeek Flash 处理。每站每天最多 10 次，需公网 HTTPS。',
                '點擊後只將例句傳給 VanBlog AI，經 OpenRouter 由 DeepSeek Flash 處理。每站每天最多 10 次，需要公開 HTTPS。',
                'Click to send the sample to VanBlog AI via OpenRouter and DeepSeek Flash. Up to 10 edits per site daily. Public HTTPS required.',
              )
            )}
          </p>
          <Button
            disabled={!!busy}
            className="w-full mt-2"
            variant="outline"
            data-testid="setup-sample"
            onClick={revise}
          >
            <Sparkles size={16} />
            {busy === 'edit'
              ? m('正在精简…', '正在精簡…', 'Revising…')
              : own
                ? m('用我的模型精简', '用我的模型精簡', 'Try my model')
                : status?.customGateway
                  ? m('试用自定义服务', '試用自訂服務', 'Try custom service')
                  : m('试用 VanBlog AI', '試用 VanBlog AI', 'Try VanBlog AI')}
          </Button>
        </>
      )}
      {warning && (
        <p role="alert" className="text-sm mt-2">
          {warning}
        </p>
      )}
      <Button
        className="w-full mt-2"
        variant="ghost"
        disabled={!!busy}
        onClick={connect}
        data-testid="setup-connect"
      >
        <Plug size={15} />
        {m('连接自己的模型', '連接自己的模型', 'Connect your own model')}
      </Button>
      <Button className="mt-5 w-full h-11" onClick={finish} data-testid="setup-finish">
        {m('完成设置', '完成設定', 'Finish setup')}
        <ArrowRight size={16} />
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={m('模型连接', '模型連線', 'Model connection')}
        maxWidth="max-w-3xl"
      >
        {open && config && (
          <AgentProvider>
            <AiConnection cfg={config} onChange={setConfig} />
          </AgentProvider>
        )}
      </Modal>
    </>
  );
}
