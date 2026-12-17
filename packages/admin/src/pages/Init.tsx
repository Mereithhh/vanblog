import { useStudio } from '@/lib/studio';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Card, Input, Label } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';

export default function InitPage() {
  const navigate = useNavigate();
  const { t } = useAdminLocale();
  const { msg, manager } = useStudio();
  const [restore, setRestore] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [siteName, setSiteName] = useState('VanBlog');
  const [siteDesc, setSiteDesc] = useState('');
  const [author, setAuthor] = useState('');
  const [authorDesc, setAuthorDesc] = useState('');
  const [baseUrl, setBaseUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : '',
  );
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error('请填写管理员用户名和密码');
      return;
    }
    setLoading(true);
    try {
      const res = await api.initSystem({
        user: {
          username: username.trim(),
          password,
          nickname: nickname.trim() || username.trim(),
        },
        siteInfo: {
          siteName: siteName.trim() || 'VanBlog',
          siteDesc: siteDesc.trim(),
          author: author.trim() || username.trim(),
          authorDesc: authorDesc.trim(),
          baseUrl: baseUrl.trim(),
          siteLogo: '/logo.svg',
          authorLogo: '/logo.svg',
          favicon: '/logo-16.svg',
        },
      });
      if (res?.statusCode === 200) {
        toast.success('初始化成功，请登录');
        navigate(restore ? '/user/login?restore=1' : '/user/login', { replace: true });
      } else {
        toast.error(res?.message || '初始化失败');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-lg p-6">
        <div className="mb-5">
          <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
            V
          </div>
          <h1 className="text-xl font-semibold">{t('initTitle')}</h1>
          <p className="text-xs text-muted-foreground mt-1">{t('initSubtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>管理员用户名 *</Label>
              <Input
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>管理员密码 *</Label>
              <Input
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>站点名称 *</Label>
              <Input
                name="siteName"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>作者名称</Label>
              <Input
                name="author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="例如 Mereith"
              />
            </div>
          </div>

          <div>
            <Label>站点简介</Label>
            <Input value={siteDesc} onChange={(e) => setSiteDesc(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>作者昵称</Label>
              <Input value={nickname} onChange={(e) => setNickname(e.target.value)} />
            </div>
            <div>
              <Label>作者简介</Label>
              <Input value={authorDesc} onChange={(e) => setAuthorDesc(e.target.value)} />
            </div>
          </div>

          <div>
            <Label>站点 URL</Label>
            <Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          </div>

          <label className="flex gap-2 items-start text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={restore}
              onChange={(e) => setRestore(e.target.checked)}
            />
            {msg(
              '从备份恢复。创建管理员并登录后，选择 JSON 备份。',
              '從備份復原。建立管理員並登入後，選擇 JSON 備份。',
              'Restore from a backup. Create your admin account and sign in to select a JSON file.',
            )}
          </label>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? '正在初始化...' : '完成初始化'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
