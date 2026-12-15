import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useLocale } from "../../utils/localeContext";

interface CommentItem {
  id: number;
  objectId: string;
  url: string;
  nick: string;
  link?: string;
  avatar: string;
  comment: string;
  rawComment?: string;
  os?: string;
  browser?: string;
  pid?: number | null;
  rid?: number | null;
  sticky?: boolean;
  like: number;
  liked?: boolean;
  isAdmin?: boolean;
  label?: string;
  replyTo?: string;
  createdAt: string;
  children?: CommentItem[];
}

interface ReactionItem {
  index: number;
  emoji: string;
  count: number;
  active: boolean;
}

interface CommentConfig {
  forceLoginComment?: boolean;
  requireEmail?: boolean;
  commentAudit?: boolean;
  wordLimit?: number;
  pageSize?: number;
  meta?: string[];
  requiredMeta?: string[];
  enableReaction?: boolean;
  reactions?: string[];
}

interface CommentUserInfo {
  isAdmin?: boolean;
  userId?: number;
  nick?: string;
  displayName?: string;
  mail?: string;
  email?: string;
  url?: string;
  avatar?: string;
}

const QUICK_EMOJIS = [
  "😀", "😄", "😂", "🥰", "🤔", "😎", "😭", "👍", "👏", "🔥", "🎉", "❤️",
  "🙏", "✨", "💡", "🚀", "👀", "🤝",
];

const COMMENT_TOKEN_KEY = "vanblog_comment_token";
const COMMENT_PROFILE_KEY = "vanblog_comment_profile";

function getStoredToken(): string {
  if (typeof window === "undefined") return "";
  return (
    window.localStorage.getItem(COMMENT_TOKEN_KEY) ||
    window.localStorage.getItem("token") ||
    ""
  );
}

function authHeaders(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function formatRelativeTime(
  iso: string,
  t: (key: string) => string,
  tf: (key: string, vars: Record<string, string | number>) => string,
): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return t("justNow");
  if (diff < 3600) return tf("minsAgo", { n: Math.floor(diff / 60) });
  if (diff < 86400) return tf("hoursAgo", { n: Math.floor(diff / 3600) });
  if (diff < 86400 * 30) return tf("daysAgo", { n: Math.floor(diff / 86400) });
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function populateCommentCounts() {
  if (typeof document === "undefined") return;
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(".waline-comment-count[data-path]"),
  );
  if (!nodes.length) return;
  const paths = Array.from(
    new Set(nodes.map((n) => n.getAttribute("data-path") || "").filter(Boolean)),
  );
  if (!paths.length) return;
  try {
    const res = await fetch(
      `/api/comment?type=count&url=${encodeURIComponent(paths.join(","))}`,
    );
    const json = await res.json();
    const counts: number[] = Array.isArray(json?.data) ? json.data : [];
    const map = new Map<string, number>();
    paths.forEach((p, idx) => map.set(p, Number(counts[idx] || 0)));
    nodes.forEach((node) => {
      const p = node.getAttribute("data-path") || "";
      node.textContent = String(map.get(p) ?? 0);
    });
  } catch {
    // non-fatal
  }
}

export default function BuiltinComment(props: {
  enable: "true" | "false";
  visible: boolean;
  path?: string;
}) {
  const { t, tf } = useLocale();
  const [config, setConfig] = useState<CommentConfig>({
    forceLoginComment: false,
    requireEmail: false,
    pageSize: 10,
    enableReaction: true,
  });
  const request = useRef<AbortController | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState<"insertedAt_desc" | "like_desc">("insertedAt_desc");
  const [loading, setLoading] = useState(false);

  const [reactions, setReactions] = useState<ReactionItem[]>([]);
  const [reactionsEnabled, setReactionsEnabled] = useState(true);

  const [nick, setNick] = useState("");
  const [mail, setMail] = useState("");
  const [link, setLink] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const loginButton = useRef<HTMLButtonElement>(null);
  const loginEmail = useRef<HTMLInputElement>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTarget, setReplyTarget] = useState<{ id: number; rid: number; nick: string } | null>(null);

  const [authUser, setAuthUser] = useState<CommentUserInfo | null>(null);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register" | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authDisplayName, setAuthDisplayName] = useState("");
  const [authSiteUrl, setAuthSiteUrl] = useState("");

  const router = useRouter();
  const currentPath = (
    props.path ||
    router?.asPath ||
    (typeof window !== "undefined" ? window.location.pathname : "/")
  ).split(/[?#]/)[0] || "/";

  const closeLogin = () => {
    setAuthModalMode(null);
    loginButton.current?.focus();
  };

  useEffect(() => {
    if (!authModalMode) return;
    loginEmail.current?.focus();
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLogin();
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [authModalMode]);

  useEffect(() => {
    if (!showPreview) return;
    const controller = new AbortController();
    const { signal } = controller;
    setPreview(null);
    fetch("/api/comment/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comment: content }),
      signal,
    }).then(async (response) => {
      const json = await response.json();
      if (!response.ok || typeof json.data !== "string") throw new Error("Invalid preview");
      if (!signal.aborted) setPreview(json.data);
    }).catch(() => {
      if (!signal.aborted) {
        setShowPreview(false);
        toast.error(t("previewFailed"));
      }
    });
    return () => controller.abort();
  }, [showPreview, content, t]);

  // Restore saved guest profile
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(COMMENT_PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.nick) setNick(parsed.nick);
        if (parsed.mail) setMail(parsed.mail);
        if (parsed.link) setLink(parsed.link);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadComments = useCallback(
    async (targetPage = page, targetSort = sortBy, size = config.pageSize || 10) => {
      if (!props.visible) return;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const { signal } = controller;
      setLoading(true);
      setLoadFailed(false);
      try {
        const res = await fetch(
          `/api/comment?path=${encodeURIComponent(currentPath)}&page=${targetPage}&pageSize=${size}&sortBy=${targetSort}`,
          { headers: authHeaders(), signal },
        );
        const json = await res.json();
        if (!res.ok || !Array.isArray(json.data)) throw new Error("Invalid comment list");
        if (signal.aborted) return;
        setComments(json.data);
        setPage(targetPage);
        setSortBy(targetSort);
        setTotalCount(Number(json.count || 0));
        setTotalPages(Number(json.totalPages || 1));
      } catch {
        if (!signal.aborted) setLoadFailed(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [props.visible, currentPath, page, sortBy, config.pageSize],
  );

  const loadReactions = useCallback(async () => {
    if (!props.visible) return;
    try {
      const res = await fetch(
        `/api/comment/reaction?url=${encodeURIComponent(currentPath)}`,
        { headers: authHeaders() },
      );
      const json = await res.json();
      if (json?.data) {
        setReactionsEnabled(Boolean(json.data.enabled));
        setReactions(Array.isArray(json.data.items) ? json.data.items : []);
      }
    } catch {
      // ignore
    }
  }, [props.visible, currentPath]);

  const loadAuthUser = useCallback(async () => {
    if (!getStoredToken()) {
      setAuthUser(null);
      return;
    }
    try {
      const res = await fetch("/api/comment/user/me", { headers: authHeaders() });
      const json = await res.json();
      setAuthUser(json?.data || null);
    } catch {
      setAuthUser(null);
    }
  }, []);

  useEffect(() => {
    if (!props.enable || props.enable === "false") return;
    const raf = window.requestAnimationFrame(() => {
      populateCommentCounts();
    });
    if (!props.visible) {
      return () => window.cancelAnimationFrame(raf);
    }

    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setPage(1);
    setTotalPages(1);
    setComments([]);
    setTotalCount(0);
    setReplyTarget(null);
    fetch("/api/comment/config", { signal })
      .then((r) => r.json())
      .then((json) => json?.data as CommentConfig | undefined)
      .catch(() => undefined)
      .then((settings) => {
        if (signal.aborted) return;
        const next = settings || { pageSize: 10 };
        setConfig(next);
        void loadComments(1, sortBy, next.pageSize || 10);
      });

    loadAuthUser();
    loadReactions();
    return () => {
      controller.abort();
      request.current?.abort();
      window.cancelAnimationFrame(raf);
    };
  }, [props.enable, props.visible, currentPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (config.forceLoginComment && !authUser) {
      setAuthModalMode("login");
      toast.error(t("needLogin"));
      return;
    }
    if (!content.trim()) {
      toast.error(t("needContent"));
      return;
    }
    const submitNick = authUser?.nick || authUser?.displayName || nick.trim();
    const submitMail = authUser?.mail || authUser?.email || mail.trim();
    if (!submitNick) {
      toast.error(t("needNick"));
      return;
    }
    if (!authUser && (config.requireEmail || config.requiredMeta?.includes("mail")) && !submitMail) {
      toast.error(t("needMail"));
      return;
    }

    setSubmitting(true);
    try {
      if (!authUser && typeof window !== "undefined") {
        window.localStorage.setItem(
          COMMENT_PROFILE_KEY,
          JSON.stringify({ nick: submitNick, mail: submitMail, link: link.trim() }),
        );
      }
      const res = await fetch("/api/comment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          url: currentPath,
          comment: content,
          nick: submitNick,
          mail: submitMail,
          link: link.trim(),
          pid: replyTarget?.id,
          rid: replyTarget?.rid,
        }),
      });
      const json = await res.json();
      if (!res.ok || json.errno) {
        toast.error(json?.message || json?.errmsg || t("commentFailed"));
        return;
      }
      setContent("");
      setReplyTarget(null);
      setShowPreview(false);
      if (json?.data?.status === "waiting") {
        toast.success(t("commentPending"));
      } else {
        toast.success(t("commentSuccess"));
      }
      await loadComments(1, sortBy);
      populateCommentCounts();
    } catch {
      toast.error(t("commentFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (commentId: number) => {
    try {
      const res = await fetch(`/api/comment/${commentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (res.ok && json?.data) {
        const updateItem = (item: CommentItem): CommentItem => ({
          ...item,
          like: item.id === commentId ? json.data.like : item.like,
          liked: item.id === commentId ? json.data.liked : item.liked,
          children: item.children ? item.children.map(updateItem) : undefined,
        });
        setComments((prev) => prev.map(updateItem));
      }
    } catch {
      // ignore
    }
  };

  const handleReaction = async (index: number) => {
    try {
      const res = await fetch("/api/comment/reaction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ url: currentPath, index }),
      });
      const json = await res.json();
      if (json?.data?.items) {
        setReactions(json.data.items);
      }
    } catch {
      // ignore
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint =
      authModalMode === "register"
        ? "/api/comment/user/register"
        : "/api/comment/user/login";
    const payload =
      authModalMode === "register"
        ? {
            displayName: authDisplayName,
            email: authEmail,
            password: authPassword,
            url: authSiteUrl,
          }
        : { email: authEmail, password: authPassword };
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.data?.token) {
        toast.error(json?.message || t("authFailed"));
        return;
      }
      window.localStorage.setItem(COMMENT_TOKEN_KEY, json.data.token);
      setAuthModalMode(null);
      setAuthPassword("");
      await loadAuthUser();
      toast.success(authModalMode === "register" ? t("registerSuccess") : t("loginSuccess"));
    } catch {
      toast.error(t("authFailed"));
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem(COMMENT_TOKEN_KEY);
    setAuthUser(null);
    toast.success(t("logout"));
  };

  if (!props.enable || props.enable === "false") {
    return null;
  }

  if (!props.visible) {
    return <div id="waline" style={{ display: "none" }} />;
  }

  const requireEmail = Boolean(
    config.requireEmail || config.requiredMeta?.includes("mail"),
  );

  const renderCommentNode = (item: CommentItem, isChild = false) => (
    <div
      key={item.id}
      data-comment-id={item.id}
      className={`${
        isChild
          ? "mt-3 pl-3 border-l-2 border-gray-200 dark:border-dark-border"
          : "py-4 border-b border-gray-100 dark:border-dark-border"
      }`}
    >
      <div className="flex items-start gap-3">
        <img
          src={item.avatar}
          alt={item.nick}
          className="w-9 h-9 rounded-full object-cover flex-shrink-0 bg-gray-100 dark:bg-dark-1"
          loading="lazy"
        />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {item.link ? (
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="font-semibold text-gray-800 dark:text-dark hover:underline"
              >
                {item.nick}
              </a>
            ) : (
              <span className="font-semibold text-gray-800 dark:text-dark">
                {item.nick}
              </span>
            )}
            {item.isAdmin && (
              <span className="px-1.5 py-0.5 text-xs rounded bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
                {t("authorBadge")}
              </span>
            )}
            {item.sticky && (
              <span className="px-1.5 py-0.5 text-xs rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                {t("stickyBadge")}
              </span>
            )}
            {item.replyTo && (
              <span className="text-xs text-gray-400 dark:text-dark-400">
                {t("replyBtn")} @{item.replyTo}
              </span>
            )}
            <span className="text-xs text-gray-400 dark:text-dark-400">
              {formatRelativeTime(item.createdAt, t, tf)}
            </span>
            {(item.os || item.browser) && (
              <span className="text-xs text-gray-400 dark:text-dark-400 hidden sm:inline">
                {[item.os, item.browser].filter(Boolean).join(" · ")}
              </span>
            )}
          </div>
          <div
            className="mt-1.5 text-sm leading-relaxed text-gray-700 dark:text-dark break-words markdown-body"
            style={{ background: "transparent", fontSize: "0.925rem" }}
            dangerouslySetInnerHTML={{ __html: item.comment }}
          />
          <div className="mt-2 flex items-center gap-4 text-xs text-gray-500 dark:text-dark-400">
            <button
              type="button"
              onClick={() => handleLike(item.id)}
              aria-label="点赞评论"
              className={`inline-flex items-center gap-1 hover:text-gray-800 dark:hover:text-dark transition ${
                item.liked ? "text-red-500 dark:text-red-400 font-medium" : ""
              }`}
            >
              <span>{item.liked ? "♥" : "♡"}</span>
              <span>{item.like || 0}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setReplyTarget({
                  id: item.id,
                  rid: item.rid || item.id,
                  nick: item.nick,
                });
                setShowPreview(false);
                requestAnimationFrame(() => textarea.current?.focus());
              }}
              className="hover:text-gray-800 dark:hover:text-dark transition"
            >
              {t("replyBtn")}
            </button>
          </div>
          {!isChild && item.children && item.children.length > 0 && (
            <div className="mt-2">
              {item.children.map((child) => renderCommentNode(child, true))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div id="waline" className="mt-4 vanblog-comment">
      {/* Article Emoji Reactions */}
      {reactionsEnabled && reactions.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-center gap-2 py-2">
          {reactions.map((r) => (
            <button
              key={r.index}
              type="button"
              onClick={() => handleReaction(r.index)}
              aria-label={`表情反应 ${r.emoji}`}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition ${
                r.active
                  ? "border-gray-700 bg-gray-100 dark:border-gray-300 dark:bg-dark-1 font-medium"
                  : "border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500"
              }`}
            >
              <span>{r.emoji}</span>
              <span className="text-xs text-gray-600 dark:text-dark-400">
                {r.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Comment Composer (Declarative WebMCP form) */}
      <form
        onSubmit={handleSubmit}
        {...({
          toolname: "post_comment",
          tooldescription: "Submit a comment on the current VanBlog article",
        } as any)}
        className="border border-gray-200 dark:border-dark-border rounded-md bg-white dark:bg-dark-2 overflow-hidden"
      >
        {replyTarget && (
          <div className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-dark-1 border-b border-gray-200 dark:border-dark-border flex items-center justify-between">
            <span className="text-gray-600 dark:text-dark-400">
              {tf("replyingTo", { nick: replyTarget.nick })}
            </span>
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              className="text-gray-400 hover:text-gray-700 dark:hover:text-dark"
            >
              {t("cancelReply")}
            </button>
          </div>
        )}

        {!authUser ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-gray-200 dark:border-dark-border text-sm">
            <input
              type="text"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              placeholder={t("nickPlaceholder")}
              aria-label="评论昵称"
              disabled={Boolean(config.forceLoginComment)}
              className="px-3 py-2 bg-transparent outline-none border-b sm:border-b-0 sm:border-r border-gray-200 dark:border-dark-border text-gray-800 dark:text-dark placeholder-gray-400"
            />
            <input
              type="email"
              value={mail}
              onChange={(e) => setMail(e.target.value)}
              placeholder={requireEmail ? t("mailPlaceholderRequired") : t("mailPlaceholderOptional")}
              aria-label="评论邮箱"
              disabled={Boolean(config.forceLoginComment)}
              className="px-3 py-2 bg-transparent outline-none border-b sm:border-b-0 sm:border-r border-gray-200 dark:border-dark-border text-gray-800 dark:text-dark placeholder-gray-400"
            />
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder={t("websitePlaceholder")}
              aria-label="评论网址"
              disabled={Boolean(config.forceLoginComment)}
              className="px-3 py-2 bg-transparent outline-none text-gray-800 dark:text-dark placeholder-gray-400"
            />
          </div>
        ) : (
          <div className="px-3 py-2 border-b border-gray-200 dark:border-dark-border flex items-center justify-between text-xs text-gray-600 dark:text-dark-400">
            <span>
              {t("loggedInAs")}<strong>{authUser.nick || authUser.displayName}</strong>
              {authUser.isAdmin ? ` (${t("authorBadge")})` : ""}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="hover:underline text-gray-500"
            >
              {t("logout")}
            </button>
          </div>
        )}

        <div className="p-3">
          {showPreview ? (
            <div className="min-h-[96px] text-sm text-gray-700 dark:text-dark break-words markdown-body"
              aria-busy={preview === null}
              dangerouslySetInnerHTML={{ __html: preview || "…" }}
            />
          ) : (
            <textarea
              ref={textarea}
              id="vanblog-comment-textarea"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                config.forceLoginComment && !authUser
                  ? t("forceLoginNotice")
                  : replyTarget
                  ? tf("commentPlaceholderReply", { nick: replyTarget.nick })
                  : t("commentPlaceholder")
              }
              aria-label="评论内容"
              disabled={Boolean(config.forceLoginComment && !authUser)}
              className="w-full resize-y bg-transparent outline-none text-sm text-gray-800 dark:text-dark placeholder-gray-400"
            />
          )}
        </div>

        {showEmoji && (
          <div className="px-3 pb-2 flex flex-wrap gap-1.5 border-t border-gray-100 dark:border-dark-border pt-2">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setContent((c) => c + em)}
                className="px-1.5 py-0.5 rounded hover:bg-gray-100 dark:hover:bg-dark-1 text-base"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        <div className="px-3 py-2 bg-gray-50 dark:bg-dark-1 border-t border-gray-200 dark:border-dark-border flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 text-gray-500 dark:text-dark-400">
            <button
              type="button"
              onClick={() => setShowEmoji((v) => !v)}
              className="hover:text-gray-800 dark:hover:text-dark"
            >
              😀 {t("emoji")}
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="hover:text-gray-800 dark:hover:text-dark"
            >
              {showPreview ? t("closePreview") : t("preview")}
            </button>
            {!authUser && (
              <button
                type="button"
                ref={loginButton}
                aria-expanded={!!authModalMode}
                onClick={() => setAuthModalMode("login")}
                className="hover:text-gray-800 dark:hover:text-dark"
              >
                {t("loginOrRegister")}
              </button>
            )}
            {config.wordLimit ? (
              <span>
                {content.length}/{config.wordLimit}
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-1.5 rounded bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900 hover:opacity-90 disabled:opacity-50 transition font-medium"
          >
            {submitting ? t("submitting") : t("submitComment")}
          </button>
        </div>
      </form>

      {/* Comment User Login/Register Inline Box */}
      {authModalMode && (
        <div className="mt-3 p-4 border border-gray-200 dark:border-dark-border rounded-md bg-gray-50 dark:bg-dark-1 text-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="font-semibold text-gray-800 dark:text-dark">
              {authModalMode === "register" ? t("registerTitle") : t("loginTitle")}
            </span>
            <button
              type="button"
              aria-label={t("closeLogin")}
              onClick={closeLogin}
              className="text-xs text-gray-400 hover:text-gray-700"
            >
              ×
            </button>
          </div>
          <form onSubmit={handleAuthSubmit} className="space-y-2.5">
            {authModalMode === "register" && (
              <input
                type="text"
                required
                value={authDisplayName}
                onChange={(e) => setAuthDisplayName(e.target.value)}
                placeholder={t("displayNameLabel")}
                className="w-full px-3 py-1.5 rounded border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-2 text-gray-800 dark:text-dark"
              />
            )}
            <input
              type="email"
              required
              ref={loginEmail}
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder={t("emailLabel")}
              className="w-full px-3 py-1.5 rounded border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-2 text-gray-800 dark:text-dark"
            />
            <input
              type="password"
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder={t("passwordLabel")}
              className="w-full px-3 py-1.5 rounded border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-2 text-gray-800 dark:text-dark"
            />
            {authModalMode === "register" && (
              <input
                type="text"
                value={authSiteUrl}
                onChange={(e) => setAuthSiteUrl(e.target.value)}
                placeholder={t("siteUrlLabel")}
                className="w-full px-3 py-1.5 rounded border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-2 text-gray-800 dark:text-dark"
              />
            )}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() =>
                  setAuthModalMode(authModalMode === "login" ? "register" : "login")
                }
                className="text-xs text-gray-500 hover:underline"
              >
                {authModalMode === "login" ? t("switchToRegister") : t("switchToLogin")}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900 text-xs font-medium"
              >
                {authModalMode === "register" ? t("registerBtn") : t("loginBtn")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Comment List Header */}
      <div className="mt-5 pb-2 flex items-center justify-between border-b border-gray-200 dark:border-dark-border text-sm">
        <span className="font-semibold text-gray-800 dark:text-dark">
          {tf("commentCount", { n: totalCount })}
        </span>
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-dark-400">
          <button
            type="button"
            onClick={() => {
              loadComments(1, "insertedAt_desc");
            }}
            className={sortBy === "insertedAt_desc" ? "font-semibold text-gray-900 dark:text-dark" : ""}
          >
            {t("sortLatest")}
          </button>
          <button
            type="button"
            onClick={() => {
              loadComments(1, "like_desc");
            }}
            className={sortBy === "like_desc" ? "font-semibold text-gray-900 dark:text-dark" : ""}
          >
            {t("sortHottest")}
          </button>
        </div>
      </div>

      {/* Comment Items */}
      {loading ? (
        <div className="py-8 text-center text-sm text-gray-400">{t("loadingComments")}</div>
      ) : loadFailed ? (
        <div role="alert" className="py-8 text-center">
          {t("commentLoadError")}
          <button type="button" className="ml-2 underline" onClick={() => loadComments()}>{t("retry")}</button>
        </div>
      ) : comments.length === 0 ? (
        <div className="py-8 text-center text-sm text-gray-400">
          {t("noCommentsYet")}
        </div>
      ) : (
        <div>{comments.map((c) => renderCommentNode(c, false))}</div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              const p = Math.max(1, page - 1);
              loadComments(p, sortBy);
            }}
            className="px-3 py-1 rounded border border-gray-200 dark:border-dark-border disabled:opacity-40"
          >
            {t("prevPage")}
          </button>
          <span className="text-gray-500 dark:text-dark-400">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              const p = Math.min(totalPages, page + 1);
              loadComments(p, sortBy);
            }}
            className="px-3 py-1 rounded border border-gray-200 dark:border-dark-border disabled:opacity-40"
          >
            {t("nextPage")}
          </button>
        </div>
      )}
    </div>
  );
}
