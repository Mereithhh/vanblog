import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Card, Tabs, TabsList, TabsTrigger } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { escapeLogHtml } from '@/lib/utils';

export default function LogsPage() {
  const { t } = useAdminLocale();
  const [logType, setLogType] = useState('login');
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async (type = logType) => {
    setLoading(true);
    try {
      const res = await api.getLog(type, 1, 50);
      setRows(Array.isArray(res?.data?.data) ? res.data.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(logType);
  }, [logType]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('logs')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            登录审计与系统日志（严格 HTML 转义防 XSS #615 · 使用 `/api/admin/audit` #289）
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => load(logType)}>
          <RefreshCw className="h-3.5 w-3.5" />
          刷新
        </Button>
      </div>

      <Tabs value={logType} onValueChange={setLogType}>
        <TabsList>
          <TabsTrigger value="login">登录日志</TabsTrigger>
          <TabsTrigger value="system">系统日志</TabsTrigger>
          <TabsTrigger value="runPipeline">流水线日志</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="p-4">
        {loading ? (
          <div className="py-8 text-center text-xs text-muted-foreground">加载中…</div>
        ) : rows.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">暂无日志</div>
        ) : (
          <pre
            data-testid="log-terminal"
            className="max-h-[65vh] overflow-auto rounded-lg bg-zinc-950 p-4 font-mono text-xs text-zinc-200 whitespace-pre-wrap break-all space-y-1"
            dangerouslySetInnerHTML={{
              __html: rows
                .map((r) =>
                  escapeLogHtml(typeof r === 'string' ? r : JSON.stringify(r)),
                )
                .join('\n'),
            }}
          />
        )}
      </Card>
    </div>
  );
}
