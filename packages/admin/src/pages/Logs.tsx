import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Card, Tabs, TabsList, TabsTrigger } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { escapeLogHtml } from '@/lib/utils';

export default function LogsPage() {
  const { t } = useAdminLocale();
  const [logType, setLogType] = useState('login');
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = async (type = logType, p = page) => {
    setLoading(true);
    try {
      const res = await api.getLog(type, p, pageSize);
      const list = Array.isArray(res?.data?.data) ? res.data.data : [];
      setRows(list);
      setTotal(Number(res?.data?.total ?? list.length));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(logType, page);
  }, [logType, page]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('logs')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            查看登录记录、站点事件和流水线运行结果（共 {total} 条）。
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => load(logType, page)}>
          <RefreshCw className="h-3.5 w-3.5" />
          刷新
        </Button>
      </div>

      <Tabs
        value={logType}
        onValueChange={(v) => {
          setLogType(v);
          setPage(1);
        }}
      >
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

      {total > pageSize && (
        <Card className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground">
            第 {page} / {totalPages} 页 · 共 {total} 条日志
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              上一页
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              下一页
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
