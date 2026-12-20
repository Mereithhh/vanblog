import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from '@/components/Layout/AppShell';
import { AgentProvider } from '@/lib/agentContext';
import { api, getToken } from '@/lib/api';
import { applyThemeMode, getStoredTheme } from '@/lib/theme';
import { mountAdminWebMcp } from '@/lib/webmcp';
import AgentPage from '@/pages/Agent';
import ArticlesPage from '@/pages/Articles';
import CommentsPage from '@/pages/Comments';
import Dashboard from '@/pages/Dashboard';
import DataManagePage from '@/pages/DataManage';
import DraftsPage from '@/pages/Drafts';
import EditorPage from '@/pages/EditorPage';
import { AboutPage, CustomPagesPage, PipelinesPage } from '@/pages/Extras';
import InitPage from '@/pages/Init';
import Login from '@/pages/Login';
import LogsPage from '@/pages/Logs';
import MediaPage from '@/pages/Media';
import PluginsPage from '@/pages/Plugins';
import Restore from '@/pages/Restore';
import SettingsPage from '@/pages/Settings';
import TemplatesPage from '@/pages/Templates';
import { ManagerContext } from '@/lib/studio';
import Moments from '@/pages/Moments';
import ThemesPage from '@/pages/Themes';

function AdminRoutes() {
  const location = useLocation();
  const [meta, setMeta] = useState<any>(null);
  const [ready, setReady] = useState(false);

  const loadMeta = useCallback(async () => {
    const isPublicRoute =
      location.pathname === '/user/login' ||
      location.pathname === '/user/restore' ||
      location.pathname === '/init';
    const hasToken = Boolean(getToken());
    if (isPublicRoute && !hasToken) {
      setMeta(null);
      setReady(true);
      return;
    }
    try {
      const res = await api.fetchAllMeta(isPublicRoute || !hasToken);
      if (res?.statusCode === 233) {
        setMeta({ needsInit: true });
      } else if (res?.statusCode === 200) {
        setMeta(res.data || {});
      } else {
        setMeta(null);
      }
    } catch {
      setMeta(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    applyThemeMode(getStoredTheme());
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    if (!location.pathname.startsWith('/editor')) {
      window.scrollTo({ top: 0 });
    }
  }, [location.pathname]);

  // Mount Admin WebMCP tools whenever authenticated
  useEffect(() => {
    if (!meta?.user) return;
    return mountAdminWebMcp();
  }, [meta?.user]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading VanBlog Studio…
      </div>
    );
  }

  const isAuth = Boolean(meta?.user);
  const needsInit = Boolean(meta?.needsInit);

  return (
    <Routes>
      <Route path="/init" element={<InitPage onLogin={loadMeta} authenticated={isAuth} />} />
      <Route path="/user/login" element={<Login onLogin={loadMeta} />} />
      <Route path="/user/restore" element={<Restore />} />
      <Route
        path="/*"
        element={
          needsInit ? (
            <Navigate to="/init" replace />
          ) : !isAuth ? (
            <Navigate to="/user/login" replace />
          ) : (
            <ManagerContext.Provider
              value={Number(meta.user.id) === 0 || meta.user.permissions?.includes('all') === true}
            >
              <AgentProvider>
                <AppShell meta={meta}>
                  <Routes>
                    <Route path="/welcome" element={<Dashboard meta={meta} />} />
                    <Route path="/agent" element={<AgentPage />} />
                    <Route path="/moment" element={<Moments />} />
                    <Route path="/article" element={<ArticlesPage demo={meta.isDemo} />} />
                    <Route path="/draft" element={<DraftsPage />} />
                    <Route
                      path="/editor"
                      element={
                        <EditorPage
                          key={location.search}
                          userId={meta.user.id ?? meta.user.name}
                          version={meta.version}
                          isDemo={meta.isDemo}
                        />
                      }
                    />
                    <Route path="/static/img" element={<MediaPage />} />
                    <Route path="/site/comment" element={<CommentsPage />} />
                    <Route path="/site/theme" element={<ThemesPage />} />
                    <Route path="/site/plugin" element={<PluginsPage />} />
                    <Route path="/site/setting" element={<SettingsPage />} />
                    <Route path="/site/data" element={<DataManagePage />} />
                    <Route path="/site/template" element={<TemplatesPage />} />
                    <Route path="/site/customPage" element={<CustomPagesPage />} />
                    <Route path="/site/pipeline" element={<PipelinesPage />} />
                    <Route path="/site/log" element={<LogsPage />} />
                    <Route path="/about" element={<AboutPage meta={meta} />} />
                    <Route path="/" element={<Navigate to="/welcome" replace />} />
                    <Route path="*" element={<Navigate to="/welcome" replace />} />
                  </Routes>
                </AppShell>
              </AgentProvider>
            </ManagerContext.Provider>
          )
        }
      />
    </Routes>
  );
}

function AdminNotifications() {
  const writing = useLocation().pathname.startsWith('/editor');
  const offset = writing ? { bottom: 52 } : undefined;
  return (
    <Toaster
      position={writing ? 'bottom-right' : 'top-right'}
      offset={offset}
      mobileOffset={offset}
      richColors
      closeButton
    />
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/admin">
      <AdminRoutes />
      <AdminNotifications />
    </BrowserRouter>
  );
}
