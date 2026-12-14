import { ArrowUpRight, CheckCircle2, CircleAlert, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, Input, Label, Switch, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { aiPresets, aiService, changeBase, choosePreset, type AiPreset } from '@/lib/aiPresets';
import { useAdminLocale } from '@/lib/i18n';

interface Connection {
  isDemo?: boolean;
  enabled?: boolean;
  model?: string;
  baseUrl?: string;
  apiKey?: string;
  systemPrompt?: string;
}

export function AiConnection({
  cfg,
  onChange,
}: {
  cfg: Connection;
  onChange: (next: Connection) => void;
}) {
  const { locale, t } = useAdminLocale();
  const tr = (zh: string, en: string, tw: string) =>
    locale === 'en' ? en : locale === 'zh-TW' ? tw : zh;
  const [busy, setBusy] = useState<'test' | 'save'>();
  const [notice, setNotice] = useState<{ ok: boolean; text: string }>();
  const { base, preset, service } = aiService(cfg);
  const loading = cfg.enabled === undefined;
  const disabled = loading || !!busy || cfg.isDemo;
  const oldDeepSeek =
    base?.hostname === 'api.deepseek.com' && /^deepseek-(chat|reasoner)$/.test(cfg.model);
  const help: Record<AiPreset['id'], string> = {
    flash: tr(
      '适合日常改稿和整理博客。按用量付费。',
      'For everyday edits and blog tasks. Pay per use.',
      '適合日常改稿和整理部落格。按用量付費。',
    ),
    pro: tr(
      '适合梳理长文、规划多步任务。按用量付费。',
      'For long drafts and multi-step work. Pay per use.',
      '適合整理長文、規劃多步任務。按用量付費。',
    ),
    openai: tr(
      '使用 OpenAI 的 API 密钥，费用与 ChatGPT 订阅分开计算。',
      'Use an OpenAI API key. API billing is separate from ChatGPT.',
      '使用 OpenAI 的 API 金鑰，費用與 ChatGPT 訂閱分開計算。',
    ),
    anthropic: tr(
      '使用 Anthropic 的 API 密钥，费用与 Claude 订阅分开计算。',
      'Use an Anthropic API key. API billing is separate from Claude subscriptions.',
      '使用 Anthropic 的 API 金鑰，費用與 Claude 訂閱分開計算。',
    ),
    glm: tr(
      '智谱目前不收这款模型的输入和输出费用。需要申请密钥，并发量以账号为准。',
      'Zhipu currently offers free input and output for this model. A key is required and account limits apply.',
      '智譜目前不收這款模型的輸入和輸出費用。需要申請金鑰，同時請求數依帳號而定。',
    ),
    free: tr(
      '自动匹配可用的免费模型，需要密钥。有请求次数限制，模型和回复速度会变化。',
      'Routes each request to an available free model. A key and rate limits apply. Speed and model vary.',
      '自動選擇可用的免費模型，需要金鑰。請求次數有限，模型與回覆速度會變動。',
    ),
    local: tr(
      '先在自己的机器运行 ollama run qwen3.5:4b。无需付 API 费，使用本机算力。容器里的 127.0.0.1 指向容器自身，请填博客能访问的地址。密钥可填 ollama。',
      'Start locally with “ollama run qwen3.5:4b”. No API fees. Inside Docker, 127.0.0.1 is the container. Use a reachable server address and enter ollama as the key.',
      '先在自己的機器執行 ollama run qwen3.5:4b。免 API 費，使用本機算力。容器裡的 127.0.0.1 指向容器自身，請填部落格可連線的位址。金鑰可填 ollama。',
    ),
  };
  const failures: Record<string, string> = {
    dns: tr(
      '博客服务器找不到这个域名。请检查地址拼写和服务器或容器的 DNS 设置。',
      'Your blog server cannot resolve this host. Check the spelling and DNS on the server or container.',
      '部落格伺服器找不到這個網域。請檢查拼字和伺服器或容器的 DNS 設定。',
    ),
    key: tr(
      '请检查密钥是否属于这个服务，以及账号能否使用该模型。',
      'Check that the key belongs to this service and can access the model.',
      '請檢查金鑰是否屬於這個服務，以及帳號能否使用此模型。',
    ),
    credit: tr(
      '账户余额或额度不足。',
      'Check your provider balance or quota.',
      '帳戶餘額或額度不足。',
    ),
    limit: tr(
      '达到服务商限额，请稍后再试或检查用量。',
      'Provider limit reached. Try again later or check usage.',
      '已達服務商限額，請稍後再試或檢查用量。',
    ),
    model: tr(
      '请检查接口路径、模型名称和账号权限。',
      'Check the API path, model ID and access permissions.',
      '請檢查介面路徑、模型名稱和帳號權限。',
    ),
    offline: tr(
      '连接被拒绝，请检查服务是否启动、端口是否可达。',
      'Connection refused. Check that the service is running and its port is reachable.',
      '連線遭拒，請檢查服務是否啟動、連接埠是否可達。',
    ),
    timeout: tr(
      '等待模型回复超时，请稍后再试。',
      'The model timed out. Try again later.',
      '等候模型回覆逾時，請稍後再試。',
    ),
    empty: tr(
      '没有收到文字回复，请检查接口地址和模型。',
      'No text reply. Check the API address and model.',
      '未收到文字回覆，請檢查介面位址和模型。',
    ),
    other: tr(
      '模型请求失败，请检查配置和服务商状态。',
      'Request failed. Check your settings and provider status.',
      '模型請求失敗，請檢查設定和服務商狀態。',
    ),
  };

  function update(next: Connection) {
    setNotice(undefined);
    onChange(next);
  }

  async function submit(action: 'test' | 'save') {
    const error = (text: string) => setNotice({ ok: false, text });
    if (
      !base ||
      (/^(api\.)?dee+pse+k\.com$/i.test(base.hostname) && base.hostname !== 'api.deepseek.com')
    ) {
      return error(
        tr(
          '请填完整地址，例如 https://api.deepseek.com',
          'Enter the full URL, e.g. https://api.deepseek.com',
          '請填完整位址，例如 https://api.deepseek.com',
        ),
      );
    }
    if ((action === 'test' || cfg.enabled) && (!cfg.model?.trim() || !cfg.apiKey?.trim())) {
      return error(
        tr(
          '请填写模型名称和当前服务的 API Key。',
          'Enter a model ID and a key for this service.',
          '請填寫模型名稱和目前服務的 API Key。',
        ),
      );
    }
    setBusy(action);
    setNotice(undefined);
    try {
      const res =
        action === 'test' ? await api.testAiConnection(cfg) : await api.updateAiSetting(cfg);
      const data = res?.data;
      if (res?.statusCode !== 200 || !data) return error(res?.message || failures.other);
      if (action === 'save') {
        onChange(data);
        setNotice({ ok: true, text: tr('AI 设置已保存', 'AI settings saved', 'AI 設定已儲存') });
      } else if (data.ok) {
        setNotice({
          ok: true,
          text: [
            data.model,
            data.latencyMs + ' ms',
            tr(
              '已收到文字回复。保存后生效。',
              'Text reply received. Save to apply.',
              '已收到文字回覆。儲存後生效。',
            ),
          ].join(' · '),
        });
      } else {
        error(
          [
            data.host,
            data.status && 'HTTP ' + data.status,
            failures[data.reason] || data.message || failures.other,
          ]
            .filter(Boolean)
            .join(' · '),
        );
      }
    } catch {
      error(
        tr(
          '无法连接博客后台，请检查网络后重试。',
          'Cannot reach the blog server. Check your connection and retry.',
          '無法連線到部落格後台，請檢查網路後重試。',
        ),
      );
    } finally {
      setBusy(undefined);
    }
  }

  const group = (title: string, presets: readonly AiPreset[]) => (
    <div className="sm:grid sm:grid-cols-[6rem_1fr] gap-1.5 items-baseline">
      <span className="block mb-1.5 sm:mb-0 text-xs text-muted-foreground">{title}</span>
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={preset === p}
            data-testid={'ai-preset-' + p.id}
            disabled={loading || !!busy}
            onClick={() => update(choosePreset(cfg, p))}
            className="inline-flex items-center justify-center min-h-9 sm:min-h-8 rounded-lg border border-border px-1 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium transition-colors hover:border-primary/50 hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/30 aria-pressed:border-blue-500/40 aria-pressed:bg-blue-500/10 aria-pressed:text-blue-700 dark:aria-pressed:text-blue-300 cursor-pointer"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <Card data-testid="ai-connection" className="space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          {tr('连接 AI 服务', 'Connect an AI service', '連接 AI 服務')}
        </h2>
        <Switch
          aria-label={tr('启用 AI', 'Enable AI', '啟用 AI')}
          checked={cfg.enabled}
          disabled={disabled}
          onCheckedChange={(enabled) => update({ ...cfg, enabled })}
        />
      </div>
      <div className="space-y-2">
        {group(
          tr('常用模型', 'Popular', '常用模型'),
          aiPresets.filter((p) => p.group === 'paid'),
        )}
        {group(
          tr('免费或本地', 'Free or local', '免費或本機'),
          aiPresets.filter((p) => p.group === 'freeOrLocal'),
        )}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-muted/60 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
        {cfg.isDemo ? (
          tr(
            '演示站仅供预览，请勿输入密钥。',
            'Preview only. Never enter keys on the demo.',
            '展示站僅供預覽，請勿輸入金鑰。',
          )
        ) : (
          <>
            <span className="flex-1 min-w-[60%]">
              {oldDeepSeek
                ? tr(
                    '这是旧模型名。请点击上方 DeepSeek Flash 或 V4 Pro 后重新测试。',
                    'This is a legacy ID. Choose DeepSeek Flash or V4 Pro above and test again.',
                    '這是舊模型名稱。請點上方 DeepSeek Flash 或 V4 Pro 後重新測試。',
                  )
                : preset
                  ? help[preset.id]
                  : tr(
                      '也可以手动填写兼容 OpenAI 的接口地址和模型名称。',
                      'You can also enter an OpenAI-compatible endpoint and model ID.',
                      '也可以手動填寫相容 OpenAI 的介面位址和模型名稱。',
                    )}
            </span>
            {service && (
              <a
                href={service.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center self-start gap-0.5 font-medium text-primary hover:underline"
              >
                {service.id === 'local'
                  ? tr('安装模型', 'Install model', '安裝模型')
                  : tr('获取密钥', 'Get API key', '取得金鑰')}
                <ArrowUpRight size={13} />
              </a>
            )}
          </>
        )}
      </div>
      <fieldset disabled={disabled} className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="min-w-0">
          <Label htmlFor="ai-base">{tr('接口地址', 'API base URL', '介面位址')}</Label>
          <Input
            id="ai-base"
            value={cfg.baseUrl || ''}
            onChange={(e) => update(changeBase(cfg, e.target.value))}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://api.deepseek.com"
          />
        </div>
        <div className="min-w-0">
          <Label htmlFor="ai-model">{tr('模型名称', 'Model ID', '模型名稱')}</Label>
          <Input
            id="ai-model"
            value={cfg.model || ''}
            onChange={(e) => update({ ...cfg, model: e.target.value })}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            placeholder="deepseek-flash"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="ai-key">API Key</Label>
          <Input
            id="ai-key"
            type="password"
            autoComplete="new-password"
            placeholder={tr(
              '填写当前服务的密钥',
              'Enter a key for this service',
              '填寫目前服務的金鑰',
            )}
            value={cfg.apiKey || ''}
            onChange={(e) => update({ ...cfg, apiKey: e.target.value })}
          />
        </div>
        <details className="sm:col-span-2" open={!!cfg.systemPrompt || undefined}>
          <summary className="text-xs cursor-pointer text-muted-foreground">
            {tr(
              '自定义系统提示词（可选）',
              'Custom system prompt (optional)',
              '自訂系統提示詞（選填）',
            )}
          </summary>
          <Textarea
            rows={2}
            className="mt-2"
            aria-label={tr('系统提示词', 'System prompt', '系統提示詞')}
            value={cfg.systemPrompt || ''}
            onChange={(e) => update({ ...cfg, systemPrompt: e.target.value })}
          />
        </details>
      </fieldset>
      {notice && (
        <div
          role={notice.ok ? 'status' : 'alert'}
          className={
            'flex items-start gap-2 text-xs leading-5 [overflow-wrap:anywhere] ' +
            (notice.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-destructive')
          }
        >
          {notice.ok ? (
            <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
          ) : (
            <CircleAlert size={15} className="shrink-0 mt-0.5" />
          )}
          {notice.text}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 min-w-[11rem] text-xs text-muted-foreground leading-relaxed">
          {cfg.isDemo
            ? null
            : tr(
                '测试会发一条简短请求，可能计费。改稿内容会发给所选服务。',
                'A short test request may incur a charge. Edits send your text to the provider.',
                '測試會送出一條簡短請求，可能計費。改稿內容會傳給所選服務。',
              )}
        </p>
        <div className="flex gap-2 ml-auto">
          <Button variant="outline" disabled={disabled} onClick={() => submit('test')}>
            {busy === 'test' && <Loader2 size={14} className="animate-spin" />}
            {tr('测试连接', 'Test connection', '測試連線')}
          </Button>
          <Button disabled={disabled} onClick={() => submit('save')}>
            {t('save')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
