import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Card, Input, Label } from '@/components/ui';
import { api } from '@/lib/api';

export default function Restore() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password || !key.trim()) {
      toast.error('请填写完整信息');
      return;
    }
    setLoading(true);
    try {
      const res = await api.restore({ name: name.trim(), password, key: key.trim() });
      if (res?.statusCode === 200) {
        toast.success('重置密码成功，请使用新密码登录');
        navigate('/user/login', { replace: true });
      } else {
        toast.error(res?.message || '重置失败，请核对 /var/log/restore.key');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm p-6">
        <h1 className="text-lg font-semibold mb-1">重置管理员密码</h1>
        <p className="text-xs text-muted-foreground mb-5">
          恢复密钥位于容器日志目录 <code>/var/log/restore.key</code>。重置密码时会同时关闭管理员两步验证（2FA）。
        </p>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <Label>新用户名</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label>新密码</Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <Label>恢复密钥 (restore.key)</Label>
            <Input value={key} onChange={(e) => setKey(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? '提交中...' : '重置并前往登录'}
          </Button>
        </form>
        <div className="mt-4 text-center text-xs">
          <Link to="/user/login" className="text-muted-foreground hover:text-foreground">
            返回登录
          </Link>
        </div>
      </Card>
    </div>
  );
}
