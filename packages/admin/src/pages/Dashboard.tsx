import {
  ArrowRight,
  Check,
  Cpu,
  Database,
  Eye,
  FileText,
  Palette,
  PenLine,
  Plug,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { Badge, Button, Card } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { formatDate } from '@/lib/utils';

export default function Dashboard({ meta }: { meta?: any }) {
  const navigate = useNavigate();
  const { t, locale, localizeItem } = useAdminLocale();
  const [days, setDays] = useState(14);
  const [overview, setOverview] = useState<any>(null);
  const [recentArticles, setRecentArticles] = useState<any[]>([]);
  const [recentDrafts, setRecentDrafts] = useState<any[]>([]);
  const [draftsTotal, setDraftsTotal] = useState(0);
  const [pendingComments, setPendingComments] = useState<any[]>([]);
  const [pendingCommentsTotal, setPendingCommentsTotal] = useState(0);
  const [themes, setThemes] = useState<any[]>([]);
  const [plugins, setPlugins] = useState<any[]>([]);

  const load = async () => {
    const [ovRes, artRes, drRes, comRes, thRes, plRes] = await Promise.all([
      api.getWelcomeData('overview', days).catch(() => null),
      api.getArticles({ page: 1, pageSize: 4 }).catch(() => null),
      api.getDrafts({ page: 1, pageSize: 3 }).catch(() => null),
      api.getComments({ status: 'waiting', page: 1, pageSize: 5 }).catch(() => null),
      api.listThemes().catch(() => null),
      api.listPlugins().catch(() => null),
    ]);
    if (ovRes?.data) setOverview(ovRes.data);
    setRecentArticles(artRes?.data?.articles || []);
    const draftList = drRes?.data?.drafts || [];
    setRecentDrafts(draftList);
    setDraftsTotal(Number(drRes?.data?.total ?? draftList.length));
    const commentList = comRes?.data?.data || comRes?.data?.items || comRes?.data?.comments || [];
    setPendingComments(commentList);
    setPendingCommentsTotal(Number(comRes?.data?.total ?? commentList.length));
    setThemes(Array.isArray(thRes?.data) ? thRes.data : []);
    setPlugins(Array.isArray(plRes?.data) ? plRes.data : []);
  };

  useEffect(() => {
    load();
  }, [days]);

  const chartData = useMemo(() => {
    const each = overview?.viewer?.grid?.each || [];
    return each.map((item: any) => ({
      date: String(item.date || '').slice(5),
      UV: Number(item.visited || 0),
      PV: Number(item.viewer || 0),
    }));
  }, [overview]);

  const activeTheme = themes.find((th) => th.active) || themes[0];
  const enabledPlugins = plugins.filter((p) => p.enabled).length;
  const authorName = meta?.user?.nickname || meta?.user?.name;

  const handleApproveComment = async (id: number) => {
    const res = await api.updateComment(id, { status: 'approved' });
    if (res?.statusCode === 200) {
      toast.success('评论已通过审核');
      setPendingComments((prev) => prev.filter((c) => c.id !== id));
      setPendingCommentsTotal((n) => Math.max(0, n - 1));
    } else {
      toast.error(res?.message || '审核失败');
    }
  };

  const handleQuickCreateDraft = async () => {
    const res = await api.createDraft({
      title: locale === 'en' ? 'Untitled draft' : '未命名草稿',
      content: '',
      category: '默认分类',
      tags: [],
    });
    if (res?.statusCode === 200 && res?.data?.id) {
      navigate(`/editor?type=draft&id=${res.data.id}`);
    }
  };

  return (
    <div data-testid="v2-dashboard" className="space-y-6">
      {/* Greeting + Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t('welcomeBack')}{authorName ? `，${authorName}` : ''}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {pendingCommentsTotal > 0
              ? t('commentsForReview').replace('{count}', String(pendingCommentsTotal))
              : t('noCommentsForReview')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" onClick={()=>navigate('/editor?type=draft&tools=1')} data-testid="outline-starter">
            <Sparkles className="size-4 text-indigo-500"/>
            {locale==='en'?'Start with an outline':locale==='zh-TW'?'從大綱開始':'从提纲开始'}
          </Button>
          <Button variant="outline" onClick={handleQuickCreateDraft}>
            {t('quickAiDraft')}
          </Button>
          <Button onClick={() => navigate('/article?new=1')}>
            <PenLine className="h-4 w-4" />
            {t('quickNewArticle')}
          </Button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: t('kpiArticles'),
            value: overview?.total?.articleNum ?? 0,
            sub: `${draftsTotal} 草稿`,
            Icon: FileText,
          },
          {
            label: t('kpiWords'),
            value: (overview?.total?.wordCount ?? 0).toLocaleString(),
            sub: 'Markdown',
            Icon: PenLine,
          },
          {
            label: t('kpiVisitors'),
            value: (overview?.viewer?.now?.visited ?? 0).toLocaleString(),
            sub: `${t('todayAdded')} +${overview?.viewer?.add?.visited ?? 0}`,
            Icon: Users,
          },
          {
            label: t('kpiViews'),
            value: (overview?.viewer?.now?.viewer ?? 0).toLocaleString(),
            sub: `${t('todayAdded')} +${overview?.viewer?.add?.viewer ?? 0}`,
            Icon: Eye,
          },
        ].map(({ label, value, sub, Icon }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{label}</span>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{value}</div>
            <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">{sub}</div>
          </Card>
        ))}
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns: Traffic Chart + Continue Writing */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold">{t('trafficTrend')}</h2>
                <p className="text-xs text-muted-foreground">UV / PV 合并趋势</p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 text-xs">
                {[7, 14, 30].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setDays(n)}
                    className={`rounded-md px-2.5 py-1 cursor-pointer transition ${
                      days === n
                        ? 'bg-card text-foreground font-medium shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {n}d
                  </button>
                ))}
              </div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="vbPvGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="vbUvGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--vb-border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--vb-muted-fg)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--vb-muted-fg)' }} width={34} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--vb-card)',
                      border: '1px solid var(--vb-border)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="PV"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fill="url(#vbPvGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="UV"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#vbUvGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">{t('continueWriting')}</h2>
              <Link
                to="/article"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                全部文章 <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="divide-y divide-border">
              {recentDrafts.map((d) => (
                <div key={`d-${d.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="warning">草稿</Badge>
                      <Link
                        to={`/editor?type=draft&id=${d.id}`}
                        className="text-sm font-medium truncate hover:underline"
                      >
                        {d.title}
                      </Link>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      更新于 {formatDate(d.updatedAt)} · {d.category}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/editor?type=draft&id=${d.id}`)}
                  >
                    继续写
                  </Button>
                </div>
              ))}

              {recentArticles.map((a) => (
                <div key={`a-${a.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">已发布</Badge>
                      <Link
                        to={`/editor?type=article&id=${a.id}`}
                        className="text-sm font-medium truncate hover:underline"
                      >
                        {a.title}
                      </Link>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(a.updatedAt)} · {a.category} · {a.viewer || 0} 阅读
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/editor?type=article&id=${a.id}`)}
                  >
                    编辑
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column: Pending Comments + Bento Ecosystem Status Card */}
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">{t('pendingComments')}</h2>
              <Link to="/site/comment" className="text-xs text-muted-foreground hover:text-foreground">
                全部 →
              </Link>
            </div>
            {pendingComments.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                暂无待审核评论
              </div>
            ) : (
              <div className="divide-y divide-border">
                {pendingComments.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium">{c.nick}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                        {c.rawComment || c.comment}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 h-7 px-2"
                      onClick={() => handleApproveComment(c.id)}
                    >
                      <Check className="h-3 w-3" />
                      通过
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card data-testid="bento-ecosystem-card" className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">{t('ecosystemStatus')}</h2>
              <Badge variant="success">{meta?.version || '—'}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/site/theme"
                className="rounded-lg border border-border bg-muted/40 p-3 hover:bg-muted transition"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Palette className="h-3.5 w-3.5" />
                  <span>{t('activeThemeLabel')}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold truncate">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ background: activeTheme?.manifest?.previewColor || '#18181b' }}
                  />
                  <span className="truncate">{activeTheme ? localizeItem(activeTheme).name : 'Default'}</span>
                </div>
              </Link>

              <Link
                to="/site/plugin"
                className="rounded-lg border border-border bg-muted/40 p-3 hover:bg-muted transition"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Plug className="h-3.5 w-3.5" />
                  <span>{t('activePluginsLabel')}</span>
                </div>
                <div className="mt-1.5 text-xs font-semibold">
                  {enabledPlugins} / {plugins.length}
                </div>
              </Link>

              <Link
                to="/site/setting?tab=ai"
                className="rounded-lg border border-border bg-muted/40 p-3 hover:bg-muted transition"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>{t('mcpStatusLabel')}</span>
                </div>
                <div className="mt-1.5 text-xs font-semibold">{t('connectAi')}</div>
              </Link>

              <a
                href="/llms.txt"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border bg-muted/40 p-3 hover:bg-muted transition"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Database className="h-3.5 w-3.5" />
                  <span>{t('publicIndex')}</span>
                </div>
                <div className="mt-1.5 text-xs font-semibold">llms.txt</div>
              </a>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
