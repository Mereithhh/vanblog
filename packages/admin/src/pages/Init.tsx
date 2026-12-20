import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe2,
  Import,
  PenLine,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Input, NativeSelect } from '@/components/ui';
import { api, setToken } from '@/lib/api';
import { ADMIN_LOCALES, type AdminLocale, useAdminLocale } from '@/lib/i18n';
import { useStudio } from '@/lib/studio';
import { SetupAI } from './SetupAI';
import './setup.css';

const previews = import.meta.glob<string>('../../../../docs/public/assets/themes/*-light.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const defaultTheme = 'vanblog-v2';
const backup = '/site/setting?tab=backup';

function Cover({ name }: { name: string }) {
  const { msg } = useStudio();
  return (
    <div className="vb-cover" aria-hidden="true">
      <svg viewBox="0 0 460 520" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="morning" x2="0" y2="1">
            <stop stopColor="#c5d8ff" />
            <stop offset=".62" stopColor="#fcf6ea" />
            <stop offset="1" stopColor="#f6bd8b" />
          </linearGradient>
          <linearGradient id="ridge" x2=".9" y2="1">
            <stop stopColor="#526ebe" />
            <stop offset="1" stopColor="#193277" />
          </linearGradient>
        </defs>
        <path fill="url(#morning)" d="M0 0h460v520H0z" />
        <circle cx="324" cy="299" r="58" fill="#ffb35f" />
        <path
          fill="#b0bfe4"
          d="m0 320 61-27 42 12 48-23 76 34 33-7 45 18 60-21 27 7 68-35v242H0z"
        />
        <path fill="#849dd6" d="m0 314 63 12 51-8 82 28 58-7 51 16 54-20 101-13v198H0z" />
        <path fill="#6581c4" d="m0 350 46-15 77 28 61-4 46 12 64 3 94-46 72-13v205H0z" />
        <path fill="url(#ridge)" d="M0 380q72-45 172 20t288-50v170H0z" />
        <path fill="#203b83" d="M0 396q118 5 207 53t253-29v100H0z" />
        <path fill="#112859" d="M0 484q70-58 209-19t251-6v61H0z" />
        <g fill="none" stroke="#244580" strokeLinecap="round" strokeWidth="2">
          <path d="M90 230q7-1 11 6 1-6 10-10m18-15q5 1 8 6 3-6 10-6m40 39q5 0 8 5 2-4 7-6" />
        </g>
      </svg>
      <div className="absolute top-[12%] inset-x-8 text-center text-[#162d60]">
        <div className="text-xs tracking-[.24em] uppercase">
          {msg('我的博客', '我的部落格', 'My blog')}
        </div>
        <div className="mt-3 font-serif text-3xl font-semibold break-words line-clamp-2">
          {name || 'VanBlog'}
        </div>
      </div>
    </div>
  );
}

export default function InitPage({
  onLogin,
  authenticated,
}: {
  onLogin: () => Promise<void>;
  authenticated: boolean;
}) {
  const navigate = useNavigate();
  const { locale, setLocale } = useAdminLocale();
  const { msg: m } = useStudio();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [restore, setRestore] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [siteName, setSiteName] = useState('VanBlog');
  const [baseUrl, setBaseUrl] = useState(window.location.origin);
  const [author, setAuthor] = useState('');
  const [bio, setBio] = useState('');
  const [description, setDescription] = useState('');
  const [theme, setTheme] = useState(defaultTheme);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [themeError, setThemeError] = useState(false);
  const themes = [
    [defaultTheme, 'Studio'],
    ['editorial-serif', m('书页', '書頁', 'Editorial')],
    ['minimal-mono', m('极简', '極簡', 'Minimal')],
  ];
  const labels = [
    m('账号', '帳號', 'Account'),
    m('外观', '外觀', 'Design'),
    m('写作', '寫作', 'Writing'),
  ];
  const move = (next: typeof step) => {
    setError('');
    setStep(next);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    if (authenticated && !busy && step < 3)
      navigate(restore ? backup : '/welcome', { replace: true });
  }, [authenticated, busy, step, restore, navigate]);

  async function create(skip = false) {
    if (busy) return;
    setBusy(true);
    setError('');
    const name = username.trim();
    const byline = (!skip && author.trim()) || siteName.trim() || 'VanBlog';
    let created = false;
    try {
      const init = await api.initSystem({
        user: { username: name, password, nickname: byline },
        siteInfo: {
          siteName: siteName.trim() || 'VanBlog',
          siteDesc: skip ? '' : description.trim(),
          author: byline,
          authorDesc: skip ? '' : bio.trim(),
          baseUrl: baseUrl.trim().replace(/\/+$/, ''),
          siteLogo: '/logo.svg',
          authorLogo: '/logo.svg',
          favicon: '/logo-16.svg',
        },
      });
      if (init.statusCode !== 200) {
        setError(
          init.message ||
            m(
              '创建失败，请稍后重试。',
              '建立失敗，請稍後重試。',
              'Could not create your blog. Try again.',
            ),
        );
        return;
      }
      created = true;
      const login = await api.login(name, password);
      if (login.statusCode !== 200 || !login.data?.token) throw Error();
      setToken(login.data.token);
      await onLogin();
      if (restore) {
        navigate(backup, { replace: true });
        return;
      }
      if (!skip && theme !== defaultTheme) {
        try {
          const result = await api.activateTheme(theme);
          setThemeError(result.statusCode !== 200);
        } catch {
          setThemeError(true);
        }
      }
      move(3);
    } catch {
      if (created) {
        toast.info(
          m(
            '博客已创建，请用刚才的账号登录。',
            '部落格已建立，請用剛才的帳號登入。',
            'Your blog is ready. Sign in with your new account.',
          ),
        );
        navigate(restore ? '/user/login?restore=1' : '/user/login', { replace: true });
      } else
        setError(
          m(
            '未收到服务器确认。请检查网络，或尝试登录。',
            '未收到伺服器確認。請檢查網路或嘗試登入。',
            'No confirmation. Check your connection or try signing in.',
          ),
        );
    } finally {
      if (created) setPassword('');
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (step === 2) return void create();
    if (!username.trim() || !password || (!restore && !siteName.trim()))
      return setError(m('请填完必填项。', '請填完必填項。', 'Fill in the required fields.'));
    try {
      const url = new URL(baseUrl);
      if (
        !['https:', 'http:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      )
        throw Error();
    } catch {
      return setError(
        m('请填写完整的博客网址。', '請填寫完整的部落格網址。', 'Enter the full blog URL.'),
      );
    }
    if (restore) return void create(true);
    move(2);
  }
  const heading = restore
    ? m('从备份恢复', '從備份復原', 'Restore a backup')
    : step === 1
      ? m('欢迎使用 VanBlog', '歡迎使用 VanBlog', 'Welcome to VanBlog')
      : step === 2
        ? m('让博客有你的风格', '讓部落格有你的風格', 'Make it yours')
        : step === 3
          ? m('认识你的 AI 写作助手', '認識你的 AI 寫作助手', 'Meet your AI editor')
          : m('博客准备好了', '部落格準備好了', 'Your blog is ready');
  function field(
    label: string,
    name: string,
    value: string,
    change: (v: string) => void,
    placeholder = '',
    required = false,
  ) {
    return (
      <label className="block space-y-1.5 text-sm font-medium">
        {label}
        <Input
          name={name}
          required={required}
          type={name === 'password' ? 'password' : name === 'baseUrl' ? 'url' : 'text'}
          autoComplete={
            name === 'password' ? 'new-password' : name === 'username' ? 'username' : 'off'
          }
          value={value}
          onChange={(e) => change(e.target.value)}
          placeholder={placeholder}
          className="h-10 font-normal"
        />
      </label>
    );
  }
  return (
    <main className="vb-setup">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 font-bold text-lg">
          <img width="28" height="28" src="/admin/logo.svg" alt="" />
          VanBlog
        </div>
        <label className="flex items-center gap-1 text-muted-foreground">
          <Globe2 size={16} />
          <NativeSelect
            aria-label="Language"
            className="w-auto border-0 bg-transparent shadow-none"
            value={locale}
            onChange={(e) => setLocale(e.target.value as AdminLocale)}
          >
            {ADMIN_LOCALES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </NativeSelect>
        </label>
      </header>
      <section className="vb-setup-panel" data-testid={'setup-' + (restore ? 'restore' : step)}>
        <div className="vb-setup-main">
          {!restore && step < 4 && (
            <ol className="vb-steps">
              {labels.map((label, i) => (
                <li
                  key={i}
                  aria-current={step === i + 1 ? 'step' : undefined}
                  data-done={step > i + 1}
                >
                  <span>{step > i + 1 ? <Check size={13} /> : i + 1}</span>
                  {label}
                </li>
              ))}
            </ol>
          )}
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            {heading}
          </h1>
          {step < 3 ? (
            <form onSubmit={submit}>
              <fieldset disabled={busy} className="space-y-4 min-w-0">
                {step === 1 ? (
                  <>
                    <p className="vb-setup-note">
                      {restore
                        ? m(
                            '先为新站创建管理员账号，登录后选择 VanBlog JSON 备份。',
                            '先為新站建立管理員帳號，登入後選擇 VanBlog JSON 備份。',
                            'Create an administrator account, then choose your VanBlog JSON backup.',
                          )
                        : m(
                            '给博客起个名字，创建管理账号。',
                            '為部落格取名，建立管理帳號。',
                            'Name your blog and create an admin account.',
                          )}
                    </p>
                    {!restore &&
                      field(
                        m('博客名称', '部落格名稱', 'Blog name'),
                        'siteName',
                        siteName,
                        setSiteName,
                        '',
                        true,
                      )}
                    {field(
                      m('管理员用户名', '管理員名稱', 'Admin username'),
                      'username',
                      username,
                      setUsername,
                      '',
                      true,
                    )}
                    {field(
                      m('管理员密码', '管理員密碼', 'Admin password'),
                      'password',
                      password,
                      setPassword,
                      '',
                      true,
                    )}
                    {field(
                      m('读者访问的博客网址', '讀者造訪的部落格網址', 'Public blog URL'),
                      'baseUrl',
                      baseUrl,
                      setBaseUrl,
                      'https://example.com',
                      true,
                    )}
                  </>
                ) : (
                  <>
                    <p className="vb-setup-note">
                      {m(
                        '这些信息会公开显示，以后可以修改。',
                        '這些資訊將公開顯示，日後可以修改。',
                        'These details are public. You can change them later.',
                      )}
                    </p>
                    {field(
                      m('公开署名', '公開署名', 'Public byline'),
                      'author',
                      author,
                      setAuthor,
                      siteName,
                    )}
                    {field(
                      m('作者简介', '作者簡介', 'About you'),
                      'authorDesc',
                      bio,
                      setBio,
                      m(
                        '你是谁，平时喜欢做什么？',
                        '你是誰，平常喜歡做什麼？',
                        'A sentence about yourself',
                      ),
                    )}
                    {field(
                      m('博客简介', '部落格簡介', 'Blog description'),
                      'siteDesc',
                      description,
                      setDescription,
                      m(
                        '你想在这里写些什么？',
                        '你想在這裡寫些什麼？',
                        'What will you write about?',
                      ),
                    )}
                    <div className="flex gap-2 flex-wrap">
                      {themes.map(([id, name]) => (
                        <Button
                          key={id}
                          data-testid={'pick-' + id}
                          size="sm"
                          variant={theme === id ? 'default' : 'outline'}
                          aria-pressed={theme === id}
                          onClick={() => setTheme(id)}
                        >
                          {theme === id && <Check size={14} />}
                          {name}
                        </Button>
                      ))}
                    </div>
                    <div className="md:hidden">{preview()}</div>
                  </>
                )}
                {error && (
                  <div role="alert" className="text-sm text-destructive">
                    {error}{' '}
                    <Link className="underline" to="/user/login">
                      {m('登录', '登入', 'Sign in')}
                    </Link>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {step === 2 && (
                    <Button variant="ghost" onClick={() => move(1)}>
                      <ArrowLeft size={16} />
                      {m('上一步', '上一步', 'Back')}
                    </Button>
                  )}
                  <Button type="submit" className="flex-1 h-11" data-testid="setup-next">
                    {busy
                      ? m('正在创建…', '正在建立…', 'Creating…')
                      : restore
                        ? m('继续恢复', '繼續復原', 'Continue to backup')
                        : step === 1
                          ? m('下一步', '下一步', 'Next')
                          : m('创建博客', '建立部落格', 'Create blog')}
                    <ArrowRight size={16} />
                  </Button>
                </div>
                {step === 1 ? (
                  <Button
                    variant="ghost"
                    className="w-full text-muted-foreground"
                    onClick={() => {
                      setRestore(!restore);
                      setError('');
                    }}
                  >
                    {restore ? <ArrowLeft size={15} /> : <RotateCcw size={15} />}
                    {restore
                      ? m('返回新建博客', '返回新建部落格', 'Back to setup')
                      : m('从备份恢复', '從備份復原', 'Restore a backup')}
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    className="w-full text-muted-foreground"
                    onClick={() => create(true)}
                  >
                    {m(
                      '跳过这一步，使用默认设置',
                      '略過這一步，使用預設設定',
                      'Skip and use defaults',
                    )}
                  </Button>
                )}
              </fieldset>
            </form>
          ) : step === 3 ? (
            <>
              {themeError && (
                <p role="alert">
                  {m(
                    '主题未切换，稍后可在主题管理中重试。',
                    '佈景主題未切換，稍後可在設定重試。',
                    'Theme unchanged. Retry in Themes later.',
                  )}
                </p>
              )}
              <SetupAI site={new URL(baseUrl)} finish={() => move(4)} />
            </>
          ) : (
            <div className="grid gap-3 mt-6">
              <Button
                size="lg"
                onClick={() => navigate('/editor?type=draft&tools=1', { replace: true })}
              >
                <PenLine size={16} />
                {m('写第一篇文章', '寫第一篇文章', 'Write your first post')}
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/article', { replace: true })}
              >
                <Import size={16} />
                {m('导入已有文章', '匯入已有文章', 'Import existing posts')}
              </Button>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="flex justify-center gap-2 items-center text-sm py-2"
              >
                {m('看看我的博客', '看看我的部落格', 'View my blog')}
                <ExternalLink size={15} />
              </a>
              <Link
                to="/welcome"
                replace
                className="text-center text-sm text-muted-foreground underline"
              >
                {m('进入后台', '進入後台', 'Dashboard')}
              </Link>
            </div>
          )}
        </div>
        <aside className="hidden md:flex min-w-0">
          {step === 2 ? preview() : <Cover name={siteName} />}
        </aside>
      </section>
    </main>
  );
  function preview() {
    return (
      <figure className="vb-theme-preview">
        <figcaption>
          <div className="font-semibold text-lg break-words">{siteName}</div>
          <div className="text-sm break-words">
            {[author, description].filter(Boolean).join(' · ')}
          </div>
        </figcaption>
        <img
          alt={m('主题示例', '佈景主題範例', 'Theme example')}
          src={previews[`../../../../docs/public/assets/themes/${theme}-light.webp`]}
        />
        <span className="text-xs">
          {m('主题预览 · 使用示例文章', '預覽 · 使用範例文章', 'Theme preview · Sample posts')}
        </span>
      </figure>
    );
  }
}
