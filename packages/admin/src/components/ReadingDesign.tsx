import { useState } from 'react';
import { Monitor, Moon, RotateCcw, Smartphone, Sun } from 'lucide-react';
import { Button, Input, NativeSelect, Switch, Textarea } from '@/components/ui';
import { useStudio } from '@/lib/studio';

const escape = (value: string) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
const fonts = [
  'system-ui, sans-serif',
  'Georgia, "Songti SC", serif',
  '"PingFang SC", "Microsoft YaHei", sans-serif',
  'ui-monospace, monospace',
];
type Form = Record<string, any>;

export function ReadingDesign({
  theme,
  form,
  change,
}: {
  theme: Form;
  form: Form;
  change: (next: Form) => void;
}) {
  const { msg } = useStudio();
  const [dark, setDark] = useState(false);
  const [mobile, setMobile] = useState(false);
  const cfg = form.research;
  const patch = (values: Form) => change({ ...form, research: { ...cfg, ...values } });
  const reset = () => {
    const defaults = theme.defaults || {};
    change({
      ...form,
      fontFamily: defaults.fontFamily || '',
      accentColor: defaults.accentColor || '',
      centeredLayout: Boolean(defaults.centeredLayout),
      codeTheme: defaults.codeTheme || 'default',
      research: { ...cfg, articleSize: null, articleLeading: null, overrideArticleFont: false },
    });
  };
  const recent = msg('最近文章', '最近文章', 'Recent posts');
  const comments = msg('最近评论', '最近留言', 'Recent comments');
  const ad = msg('广告', '廣告', 'Ad');
  const adPreview = cfg.adTitle
    ? `<section><small>${ad}</small><br>${escape(cfg.adTitle)}</section>`
    : '';
  const sidebar = [
    cfg.recentPosts &&
      `<section>${recent}<br><small>${msg('沿着海岸线', '沿著海岸線', 'Along the coast')}</small></section>`,
    cfg.recentComments &&
      `<section>${comments}<br><small>${msg('下一站去哪里？', '下一站去哪裡？', 'Where to next?')}</small></section>`,
    cfg.widgetText &&
      `<section>${escape(cfg.widgetTitle)}<br><small>${escape(cfg.widgetText)}</small></section>`,
    cfg.adPosition === 'sidebar' && adPreview,
  ]
    .filter(Boolean)
    .join('');
  // No network access, scripts or author-supplied HTML in the style preview.
  const srcDoc = `<!doctype html><html class="${dark ? 'dark' : ''}"><head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <style>
    *{box-sizing:border-box}body{margin:0;background:${dark ? '#141419' : '#f4f4f5'};color:${dark ? '#eee' : '#222'};font:14px/1.6 system-ui,sans-serif}
    main{display:flex;gap:16px;margin:24px auto;padding:0 16px;max-width:${form.centeredLayout ? 540 : 880}px;overflow-wrap:anywhere}
    article,section{border-radius:8px;background:${dark ? '#232328' : 'white'};padding:24px;min-width:0}article{flex:1}
    h1{font-size:1.65em;margin:0;line-height:1.3}small{font-size:12px;opacity:.75}aside{width:28%}section{padding:12px;margin:0 0 12px}
    a{color:var(--vanblog-accent,#2563eb);text-decoration:underline}blockquote{margin:1em 0;padding-left:1em;border-left:2px solid var(--vanblog-accent,#2563eb)}
    .markdown-body{font-size:16px;line-height:1.8}
    @media(max-width:480px){main{display:block;padding:0 8px;margin:12px auto}aside{display:none}article{padding:16px}}
    ${String(form.customCss || '').replace(/</g, '')}
    :root{--vanblog-accent:${String(form.accentColor || '#2563eb').replace(/[;{}<>]/g, '')}}
    [data-post-type=article] .post-content .markdown-body{
      ${cfg.articleSize ? 'font-size:' + Number(cfg.articleSize) + 'px;' : ''}
      ${cfg.articleLeading ? 'line-height:' + Number(cfg.articleLeading) + ';' : ''}
      ${form.fontFamily ? 'font-family:' + String(form.fontFamily).replace(/[;{}<>]/g, '') + ';' : ''}}
    </style></head><body><main data-post-type="article"><article class="post-card">
    <h1>${msg('雨后的散步', '雨後的散步', 'A walk after the rain')}</h1>
    <small>VanBlog　·　${msg('随笔', '隨筆', 'Notes')}</small>
    <div class="post-content"><div class="markdown-body">
    <p>${msg('雨停了，我沿着河岸往前走。旧书店的门还开着，门前的石阶上落了几片叶子。', '雨停了，我沿著河岸往前走。舊書店的門還開著，門前的石階上落了幾片葉子。', 'The rain stopped. I followed the river to the old bookshop. Its door was still open, a few leaves scattered on the steps.')}</p>
    <blockquote>${msg('慢一点，就能听见屋檐的水声。', '慢一點，就能聽見屋簷的水聲。', 'Slow down and you can hear the drops falling from the eaves.')}</blockquote>
    <p><a>${msg('阅读下一篇', '閱讀下一篇', 'Read next')}</a></p></div></div>
    ${cfg.adPosition === 'footer' ? adPreview : ''}</article>${sidebar ? '<aside>' + sidebar + '</aside>' : ''}</main></body></html>`;
  const field = (key: string, label: string, placeholder = '') => (
    <label className="grid gap-1">
      {label}
      <Input
        maxLength={key.endsWith('Title') ? 100 : 1024}
        data-testid={key}
        value={cfg[key] || ''}
        placeholder={placeholder}
        onChange={(e) => patch({ [key]: e.target.value })}
      />
    </label>
  );
  const toggle = (key: string, label: string) => (
    <label className="flex justify-between items-center gap-2">
      {label}
      <Switch
        data-testid={key}
        checked={cfg[key] === true}
        onCheckedChange={(v) => patch({ [key]: v })}
      />
    </label>
  );
  const preview = msg('排版预览', '排版預覽', 'Typography preview');
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] text-sm">
      <div className="grid gap-4 min-w-0">
        <div className="flex items-center justify-between">
          <strong>{msg('文章排版', '文章排版', 'Typography')}</strong>
          <Button size="sm" variant="ghost" onClick={reset} data-testid="reset-typography">
            <RotateCcw />
            {msg('恢复默认排版', '還原預設排版', 'Reset typography')}
          </Button>
        </div>
        <label className="grid gap-1">
          {msg('正文字体', '正文字型', 'Body font')}
          <Input
            data-testid="font-family"
            list="body-fonts"
            value={form.fontFamily}
            placeholder={msg(
              '选择或输入字体名称',
              '選擇或輸入字型名稱',
              'Select or type a font family',
            )}
            onChange={(e) =>
              change({
                ...form,
                fontFamily: e.target.value,
                research: { ...cfg, overrideArticleFont: true },
              })
            }
          />
          <datalist id="body-fonts">
            {fonts.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </label>
        {(
          [
            ['articleSize', msg('字号', '字級', 'Size'), 14, 24, 1, 16],
            ['articleLeading', msg('行距', '行距', 'Line height'), 1.3, 2.4, 0.05, 1.8],
          ] as const
        ).map(([key, label, min, max, step, initial]) => (
          <label key={key} className="grid gap-1">
            <span className="flex justify-between">
              {label}
              <span className="text-muted-foreground tabular-nums">
                {cfg[key] ?? msg('跟随主题', '跟隨主題', 'Theme default')}
              </span>
            </span>
            <input
              className="w-full accent-foreground"
              data-testid={key}
              type="range"
              min={min}
              max={max}
              step={step}
              value={cfg[key] ?? initial}
              onChange={(e) => patch({ [key]: Number(e.target.value) })}
            />
          </label>
        ))}
        <label className="grid gap-1">
          {msg('强调色', '強調色', 'Accent color')}
          <span className="flex items-center gap-2">
            <input
              type="color"
              aria-label={msg('选色', '選色', 'Pick color')}
              className="w-10 h-8 cursor-pointer"
              value={/^#[a-f0-9]{6}$/i.test(form.accentColor) ? form.accentColor : '#2563eb'}
              onChange={(e) => change({ ...form, accentColor: e.target.value })}
            />
            <Input
              data-testid="accent-color"
              value={form.accentColor}
              placeholder="#2563eb"
              onChange={(e) => change({ ...form, accentColor: e.target.value })}
            />
          </span>
        </label>
        <label className="flex justify-between items-center">
          {msg('居中单栏布局', '置中單欄佈局', 'Centered layout')}
          <Switch
            checked={form.centeredLayout}
            onCheckedChange={(v) => change({ ...form, centeredLayout: v })}
          />
        </label>
        <details className="border-t pt-3">
          <summary className="cursor-pointer font-medium">
            {msg('文章侧栏', '文章側欄', 'Article sidebar')}
          </summary>
          <div className="grid gap-3 mt-4">
            {toggle('recentPosts', recent)}
            {toggle('recentComments', comments)}
            {field('widgetTitle', msg('自定义标题', '自訂標題', 'Custom title'))}
            <label className="grid gap-1">
              {msg('侧栏文字', '側欄文字', 'Sidebar text')}
              <Textarea
                data-testid="widgetText"
                value={cfg.widgetText || ''}
                maxLength={500}
                onChange={(e) => patch({ widgetText: e.target.value })}
              />
            </label>
            {field('widgetLink', msg('链接（可选）', '連結（選填）', 'Optional link'), 'https://…')}
          </div>
        </details>
        <details className="border-t pt-3">
          <summary className="cursor-pointer font-medium">
            {msg('文章广告位', '文章廣告位', 'Sponsored link')}
          </summary>
          <div className="grid gap-3 mt-4">
            <NativeSelect
              aria-label={msg('展示位置', '顯示位置', 'Placement')}
              data-testid="adPosition"
              value={cfg.adPosition || 'off'}
              onChange={(e) => patch({ adPosition: e.target.value })}
            >
              <option value="off">{msg('关闭', '關閉', 'Off')}</option>
              <option value="footer">{msg('文章末尾', '文章結尾', 'After the article')}</option>
              <option value="sidebar">{msg('桌面侧栏', '桌面側欄', 'Desktop sidebar')}</option>
            </NativeSelect>
            {cfg.adPosition && cfg.adPosition !== 'off' && (
              <>
                {field('adTitle', msg('广告文案', '廣告文案', 'Ad text'))}
                {field('adLink', msg('目标链接', '目標連結', 'Destination'), 'https://…')}
                {field(
                  'adImage',
                  msg('图片（可选）', '圖片（選填）', 'Optional image'),
                  'https://…',
                )}
              </>
            )}
          </div>
        </details>
      </div>
      <div className="min-w-0 self-start lg:sticky lg:top-0">
        <div className="flex items-center gap-2 mb-3">
          <strong className="mr-auto">{preview}</strong>
          <Button
            size="icon"
            variant="outline"
            aria-pressed={mobile}
            aria-label={msg('手机预览', '手機預覽', 'Mobile preview')}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <Monitor /> : <Smartphone />}
          </Button>
          <Button
            size="icon"
            variant="outline"
            aria-pressed={dark}
            aria-label={msg('暗色预览', '深色預覽', 'Dark preview')}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </div>
        <div className="rounded-lg bg-muted overflow-hidden border">
          <iframe
            className="mx-auto w-full h-[min(48vh,460px)]"
            title={preview}
            data-testid="reading-preview"
            sandbox=""
            srcDoc={srcDoc}
            style={{ maxWidth: mobile ? 375 : undefined }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {msg(
            '示例文章仅预览排版，不加载外部资源或脚本。',
            '範例文章僅預覽排版，不載入外部資源或指令碼。',
            'Sample article only. External assets and scripts are disabled.',
          )}
        </p>
      </div>
    </div>
  );
}
