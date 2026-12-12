import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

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

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "刚刚";
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} 天前`;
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
}) {
  const [config, setConfig] = useState<CommentConfig>({
    forceLoginComment: false,
    requireEmail: false,
    pageSize: 10,
    enableReaction: true,
  });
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
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTarget, setReplyTarget] = useState<{ id: number; rid: number; nick: string } | null>(null);

  const [authUser, setAuthUser] = useState<CommentUserInfo | null>(null);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register" | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authDisplayName, setAuthDisplayName] = useState("");
  const [authSiteUrl, setAuthSiteUrl] = useState("");

  const currentPath =
    typeof window !== "undefined" ? window.location.pathname : "/";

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
    async (targetPage = page, targetSort = sortBy) => {
      if (!props.visible) return;
      setLoading(true);
      try {
        const res = await fetch(
          `/api/comment?path=${encodeURIComponent(currentPath)}&page=${targetPage}&pageSize=${config.pageSize || 10}&sortBy=${targetSort}`,
          { headers: authHeaders() },
        );
        const json = await res.json();
        setComments(Array.isArray(json?.data) ? json.data : []);
        setTotalCount(Number(json?.count || 0));
        setTotalPages(Number(json?.totalPages || 1));
      } catch {
        // ignore
      } finally {
        setLoading(false);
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
    populateCommentCounts();
    if (!props.visible) return;

    fetch("/api/comment/config")
      .then((r) => r.json())
      .then((json) => {
        if (json?.data) {
          setConfig(json.data);
        }
      })
      .catch(() => {});

    loadAuthUser();
    loadReactions();
    loadComments(1, sortBy);
  }, [props.enable, props.visible, currentPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (config.forceLoginComment && !authUser) {
      setAuthModalMode("login");
      toast.error("请先登录后发表评论");
      return;
    }
    if (!content.trim()) {
      toast.error("请输入评论内容");
      return;
    }
    const submitNick = authUser?.nick || authUser?.displayName || nick.trim();
    const submitMail = authUser?.mail || authUser?.email || mail.trim();
    if (!submitNick) {
      toast.error("请填写昵称");
      return;
    }
    if (!authUser && (config.requireEmail || config.requiredMeta?.includes("mail")) && !submitMail) {
      toast.error("请填写邮箱");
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
        toast.error(json?.message || json?.errmsg || "评论提交失败");
        return;
      }
      setContent("");
      setReplyTarget(null);
      setShowPreview(false);
      if (json?.data?.status === "waiting") {
        toast.success("评论已提交，审核通过后展示");
      } else {
        toast.success("评论发表成功");
      }
      await loadComments(1, sortBy);
      setPage(1);
      populateCommentCounts();
    } catch {
      toast.error("评论提交失败，请稍后重试");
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
        toast.error(json?.message || "认证失败");
        return;
      }
      window.localStorage.setItem(COMMENT_TOKEN_KEY, json.data.token);
      setAuthModalMode(null);
      setAuthPassword("");
      await loadAuthUser();
      toast.success(authModalMode === "register" ? "注册并登录成功" : "登录成功");
    } catch {
      toast.error("请求失败");
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem(COMMENT_TOKEN_KEY);
    setAuthUser(null);
    toast.success("已退出评论账号");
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
                博主
              </span>
            )}
            {item.sticky && (
              <span className="px-1.5 py-0.5 text-xs rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                置顶
              </span>
            )}
            {item.replyTo && (
              <span className="text-xs text-gray-400 dark:text-dark-400">
                回复 @{item.replyTo}
              </span>
            )}
            <span className="text-xs text-gray-400 dark:text-dark-400">
              {formatRelativeTime(item.createdAt)}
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
                const el = document.getElementById("vanblog-comment-textarea");
                el?.focus();
              }}
              className="hover:text-gray-800 dark:hover:text-dark transition"
            >
              回复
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

      {/* Comment Composer */}
      <form
        onSubmit={handleSubmit}
        className="border border-gray-200 dark:border-dark-border rounded-md bg-white dark:bg-dark-2 overflow-hidden"
      >
        {replyTarget && (
          <div className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-dark-1 border-b border-gray-200 dark:border-dark-border flex items-center justify-between">
            <span className="text-gray-600 dark:text-dark-400">
              正在回复 <strong>@{replyTarget.nick}</strong>
            </span>
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              className="text-gray-400 hover:text-gray-700 dark:hover:text-dark"
            >
              取消回复
            </button>
          </div>
        )}

        {!authUser ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-gray-200 dark:border-dark-border text-sm">
            <input
              type="text"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              placeholder="昵称 *"
              aria-label="评论昵称"
              disabled={Boolean(config.forceLoginComment)}
              className="px-3 py-2 bg-transparent outline-none border-b sm:border-b-0 sm:border-r border-gray-200 dark:border-dark-border text-gray-800 dark:text-dark placeholder-gray-400"
            />
            <input
              type="email"
              value={mail}
              onChange={(e) => setMail(e.target.value)}
              placeholder={requireEmail ? "邮箱 *" : "邮箱 (选填，用于接收回复通知)"}
              aria-label="评论邮箱"
              disabled={Boolean(config.forceLoginComment)}
              className="px-3 py-2 bg-transparent outline-none border-b sm:border-b-0 sm:border-r border-gray-200 dark:border-dark-border text-gray-800 dark:text-dark placeholder-gray-400"
            />
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="网址 (选填)"
              aria-label="评论网址"
              disabled={Boolean(config.forceLoginComment)}
              className="px-3 py-2 bg-transparent outline-none text-gray-800 dark:text-dark placeholder-gray-400"
            />
          </div>
        ) : (
          <div className="px-3 py-2 border-b border-gray-200 dark:border-dark-border flex items-center justify-between text-xs text-gray-600 dark:text-dark-400">
            <span>
              当前登录：<strong>{authUser.nick || authUser.displayName}</strong>
              {authUser.isAdmin ? "（博主）" : ""}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="hover:underline text-gray-500"
            >
              退出
            </button>
          </div>
        )}

        <div className="p-3">
          {showPreview ? (
            <div className="min-h-[96px] text-sm text-gray-700 dark:text-dark whitespace-pre-wrap">
              {content.trim() || "（暂无内容）"}
            </div>
          ) : (
            <textarea
              id="vanblog-comment-textarea"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                config.forceLoginComment && !authUser
                  ? "当前站点已开启强制登录评论，请先登录..."
                  : "欢迎留言，支持 Markdown 语法..."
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
              😀 表情
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="hover:text-gray-800 dark:hover:text-dark"
            >
              {showPreview ? "返回编辑" : "预览"}
            </button>
            {!authUser && (
              <button
                type="button"
                onClick={() => setAuthModalMode("login")}
                className="hover:text-gray-800 dark:hover:text-dark"
              >
                登录 / 注册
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
            {submitting ? "提交中..." : "提交评论"}
          </button>
        </div>
      </form>

      {/* Comment User Login/Register Inline Box */}
      {authModalMode && (
        <div className="mt-3 p-4 border border-gray-200 dark:border-dark-border rounded-md bg-gray-50 dark:bg-dark-1 text-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="font-semibold text-gray-800 dark:text-dark">
              {authModalMode === "register" ? "注册评论账号" : "登录评论账号"}
            </span>
            <button
              type="button"
              onClick={() => setAuthModalMode(null)}
              className="text-xs text-gray-400 hover:text-gray-700"
            >
              关闭
            </button>
          </div>
          <form onSubmit={handleAuthSubmit} className="space-y-2.5">
            {authModalMode === "register" && (
              <input
                type="text"
                required
                value={authDisplayName}
                onChange={(e) => setAuthDisplayName(e.target.value)}
                placeholder="昵称"
                className="w-full px-3 py-1.5 rounded border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-2 text-gray-800 dark:text-dark"
              />
            )}
            <input
              type="email"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="邮箱"
              className="w-full px-3 py-1.5 rounded border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-2 text-gray-800 dark:text-dark"
            />
            <input
              type="password"
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder="密码（至少 6 位）"
              className="w-full px-3 py-1.5 rounded border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-2 text-gray-800 dark:text-dark"
            />
            {authModalMode === "register" && (
              <input
                type="text"
                value={authSiteUrl}
                onChange={(e) => setAuthSiteUrl(e.target.value)}
                placeholder="个人网址（选填）"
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
                {authModalMode === "login" ? "没有账号？去注册" : "已有账号？去登录"}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900 text-xs font-medium"
              >
                {authModalMode === "register" ? "注册" : "登录"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Comment List Header */}
      <div className="mt-5 pb-2 flex items-center justify-between border-b border-gray-200 dark:border-dark-border text-sm">
        <span className="font-semibold text-gray-800 dark:text-dark">
          {totalCount} 条评论
        </span>
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-dark-400">
          <button
            type="button"
            onClick={() => {
              setSortBy("insertedAt_desc");
              loadComments(1, "insertedAt_desc");
              setPage(1);
            }}
            className={sortBy === "insertedAt_desc" ? "font-semibold text-gray-900 dark:text-dark" : ""}
          >
            最新
          </button>
          <button
            type="button"
            onClick={() => {
              setSortBy("like_desc");
              loadComments(1, "like_desc");
              setPage(1);
            }}
            className={sortBy === "like_desc" ? "font-semibold text-gray-900 dark:text-dark" : ""}
          >
            最热
          </button>
        </div>
      </div>

      {/* Comment Items */}
      {loading ? (
        <div className="py-8 text-center text-sm text-gray-400">加载评论中...</div>
      ) : comments.length === 0 ? (
        <div className="py-8 text-center text-sm text-gray-400">
          暂无评论，来抢个沙发吧~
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
              setPage(p);
              loadComments(p, sortBy);
            }}
            className="px-3 py-1 rounded border border-gray-200 dark:border-dark-border disabled:opacity-40"
          >
            上一页
          </button>
          <span className="text-gray-500 dark:text-dark-400">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              const p = Math.min(totalPages, page + 1);
              setPage(p);
              loadComments(p, sortBy);
            }}
            className="px-3 py-1 rounded border border-gray-200 dark:border-dark-border disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}
