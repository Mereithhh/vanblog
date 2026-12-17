import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';
import { Input, Label, NativeSelect } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';

type Config = Record<string, any>;

// This is a local hint only. Pasting an address never contacts the destination.
export function detectRobot(value: string) {
  try {
    const { hostname, pathname, protocol } = new URL(value);
    if (!['http:', 'https:'].includes(protocol)) return '';
    if (hostname === 'oapi.dingtalk.com' && pathname.startsWith('/robot/send')) return 'dingtalk';
    if (hostname === 'qyapi.weixin.qq.com' && pathname.startsWith('/cgi-bin/webhook/send'))
      return 'wecom';
    if (
      ['open.feishu.cn', 'open.larksuite.com'].includes(hostname) &&
      pathname.startsWith('/open-apis/bot/v2/hook/')
    )
      return 'feishu';
    if (
      ['hooks.slack.com', 'hooks.slack-gov.com'].includes(hostname) &&
      pathname.startsWith('/services/')
    )
      return 'slack';
    if (
      /^(?:(?:canary|ptb)\.)?discord(?:app)?\.com$/.test(hostname) &&
      /^\/api\/(?:v\d+\/)?webhooks\//.test(pathname)
    )
      return 'discord';
    return 'generic';
  } catch {
    return '';
  }
}

export function WebhookFields({
  config,
  saved,
  onChange,
  plugin = false,
}: {
  config: Config;
  saved?: Config;
  onChange: (value: Config) => void;
  plugin?: boolean;
}) {
  const { t } = useAdminLocale();
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const key = plugin ? 'webhookUrl' : 'webhook';
  const address = String(config[key] || '');
  const selected = config.webhookProvider || 'auto';
  const detected = detectRobot(address);
  const provider = selected === 'auto' ? detected : selected;
  const labels = {
    generic: t('webhookGeneric'),
    dingtalk: t('dingTalk'),
    wecom: t('weCom'),
    feishu: t('feishu'),
    slack: 'Slack',
    discord: 'Discord',
  };
  const savedKey = config.webhookSecretSet && config.webhookSecret === undefined;
  const signing = provider === 'dingtalk' || provider === 'feishu';
  const Reveal = revealed ? EyeOff : Eye;

  const updateDestination = (next: string) => {
    const restored = next.trim() === String(saved?.[key] || '').trim();
    onChange({
      ...config,
      [key]: next,
      webhookSecret: undefined,
      webhookSecretSet: restored && saved?.webhookSecretSet,
      webhookKeyword: restored ? saved?.webhookKeyword : '',
    });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_11.5rem]">
        <div className="min-w-0">
          <Label htmlFor={id + '-url'}>{plugin ? 'Webhook URL' : t('commentWebhook')}</Label>
          <div className="relative">
            <Input
              id={id + '-url'}
              type={revealed ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="https://..."
              className="pr-10"
              value={address}
              onChange={(e) => updateDestination(e.target.value)}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 px-3 text-muted-foreground"
              aria-label={t(revealed ? 'menuHide' : 'menuShow') + ' Webhook URL'}
              onClick={() => setRevealed(!revealed)}
            >
              <Reveal className="size-4" />
            </button>
          </div>
        </div>
        <div>
          <Label htmlFor={id + '-format'}>{t('webhookFormat')}</Label>
          <NativeSelect
            id={id + '-format'}
            value={selected}
            onChange={(e) => onChange({ ...config, webhookProvider: e.target.value })}
          >
            <option value="auto">
              {t('webhookAuto')}
              {detected ? ' · ' + labels[detected] : ''}
            </option>
            {Object.entries(labels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {!address
          ? t('webhookPlatforms')
          : !detected
            ? t('webhookInvalid')
            : provider === 'generic'
              ? t('webhookRaw')
              : provider
                ? labels[provider] + ' · ' + t('webhookText')
                : t('webhookInvalid')}
      </p>
      {signing && (
        <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor={id + '-keyword'}>{t('webhookKeyword')}</Label>
              <Input
                id={id + '-keyword'}
                value={config.webhookKeyword || ''}
                placeholder="VanBlog"
                onChange={(e) => onChange({ ...config, webhookKeyword: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor={id + '-secret'}>{t('webhookSecret')}</Label>
              <Input
                id={id + '-secret'}
                type="password"
                autoComplete="new-password"
                value={config.webhookSecret || ''}
                placeholder={savedKey ? t('secretSaved') : t('secretOptional')}
                onChange={(e) =>
                  onChange({ ...config, webhookSecret: e.target.value || undefined })
                }
              />
              {savedKey && (
                <button
                  type="button"
                  className="text-xs underline mt-1"
                  onClick={() => onChange({ ...config, webhookSecret: '' })}
                >
                  {t('removeSecret')}
                </button>
              )}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{t('webhookSecurity')}</p>
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">
        {plugin ? t('webhookPluginHelp') : t('webhookCommentHelp')}
      </p>
    </div>
  );
}
