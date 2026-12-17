import { Globe, Lock, User } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Card, Input, Label } from '@/components/ui';
import { api, setToken } from '@/lib/api';
import { ADMIN_LOCALES, useAdminLocale } from '@/lib/i18n';

export default function Login({ onLogin }: { onLogin: () => Promise<void> }) {
  const navigate = useNavigate();
  const officialDemo = window.location.hostname === 'blog-demo.mereith.com';
  const restore = new URLSearchParams(useLocation().search).get('restore') === '1';
  const { locale, setLocale, t } = useAdminLocale();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error('请输入用户名和密码');
      return;
    }
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      if (res?.statusCode === 200 && res?.data?.token) {
        setToken(res.data.token);
        await onLogin();
        toast.success('登录成功');
        navigate(restore ? '/site/setting?tab=backup' : '/welcome', { replace: true });
      } else {
        toast.error(res?.message || '用户名或密码错误');
      }
    } finally {
      setLoading(false);
    }
  };

  const cycleLocale = () => {
    const idx = ADMIN_LOCALES.findIndex((l) => l.code === locale);
    setLocale(ADMIN_LOCALES[(idx + 1) % ADMIN_LOCALES.length].code);
  };
  const currentLocale = ADMIN_LOCALES.find((l) => l.code === locale) || ADMIN_LOCALES[0];

  return (
    <div className={`flex min-h-screen flex-col items-center justify-center bg-background px-4 ${officialDemo ? 'pt-16 pb-8' : ''}`}>
      <div className={`${officialDemo ? 'absolute' : 'fixed'} top-4 left-5`}>
        <Button
          size="sm"
          variant="outline"
          data-vanblog-admin-locale={locale}
          onClick={cycleLocale}
        >
          <Globe className="h-3.5 w-3.5" />
          {currentLocale.label}
        </Button>
      </div>

      <Card className="w-full max-w-sm p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground text-lg font-bold">
            V
          </div>
          <h1 className="text-lg font-semibold tracking-tight">{t('loginTitle')}</h1>
          {officialDemo ? (
            <div className="mt-3 space-y-1 text-sm leading-6">
              <p className="font-medium">{t('demoCredentials')}</p>
              <p className="text-muted-foreground">{t('demoPrivacy')}</p>
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">{t('loginSubtitle')}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="username">{t('username')}</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="username"
                name="username"
                autoComplete="username"
                placeholder={t('username')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="password">{t('password')}</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder={t('password')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? '...' : t('signIn')}
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <a href="/" className="hover:text-foreground">
            ← {t('visitBlog')}
          </a>
          <Link to="/user/restore" className="hover:text-foreground">
            {t('forgotPassword')}
          </Link>
        </div>
      </Card>
    </div>
  );
}
