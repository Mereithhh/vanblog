import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { getReaderJson } from "../../api/getReaderJson";
import { useLocale } from "../../utils/localeContext";
import { COUNT_UNAVAILABLE, formatCountDisplay, type CountValue } from "../../utils/countPlaceholder";
import CommentIcon from "./Icon";
import CommentThread, { CommentItem } from "./CommentThread";
import { readDraft, saveDraft, type CommentSort, type ReplyTarget } from "./draft";

interface CommentRequest {
  page: number;
  sortBy: CommentSort;
  size?: number;
  focusId?: number;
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
  try {
    return window.localStorage.getItem(COMMENT_TOKEN_KEY) || window.localStorage.getItem("token") || "";
  } catch {
    return "";
  }
}

function authHeaders(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchCommentCounts(paths: string[], signal: AbortSignal): Promise<CountValue[]> {
  try {
    const json = await getReaderJson(
      `/api/comment?type=count&url=${encodeURIComponent(paths.join(","))}`,
      signal,
    );
    if (!Array.isArray(json.data)) throw new Error("Invalid counts");
    return paths.map((_, index) => {
      const count = json.data[index];
      return Number.isSafeInteger(count) && count >= 0 ? count : COUNT_UNAVAILABLE;
    });
  } catch {
    return paths.map(() => COUNT_UNAVAILABLE);
  }
}

async function populateCommentCounts(signal: AbortSignal) {
  if (typeof document === "undefined") return;
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(".waline-comment-count[data-path]"),
  );
  if (!nodes.length) return;
  const paths = Array.from(
    new Set(nodes.map((n) => n.getAttribute("data-path") || "").filter(Boolean)),
  );
  if (!paths.length) return;
  const counts = await fetchCommentCounts(paths, signal);
  if (signal.aborted) return;
  const map = new Map(paths.map((path, i) => [path, counts[i]]));
  nodes.forEach((node) => {
    node.textContent = formatCountDisplay(map.get(node.dataset.path) ?? COUNT_UNAVAILABLE);
  });
}

export default function BuiltinComment(props: {
  enable: "true" | "false";
  visible: boolean;
  path?: string;
  onCount?: (count: CountValue) => void;
}) {
  const { t, tf } = useLocale();
  const [config, setConfig] = useState<CommentConfig>({
    forceLoginComment: false,
    requireEmail: false,
    pageSize: 10,
    enableReaction: true,
  });
  const request = useRef<AbortController | null>(null);
  const [failedRequest, setFailedRequest] = useState<CommentRequest | null>(null);
  const [focusId, setFocusId] = useState<number>();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [totalCount, setTotalCount] = useState<CountValue>(null);
  const { onCount } = props;
  useEffect(() => { onCount?.(totalCount); }, [onCount, totalCount]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState<CommentSort>("insertedAt_desc");
  const [loading, setLoading] = useState(true);

  const [reactions, setReactions] = useState<ReactionItem[]>([]);
  const [reactionsEnabled, setReactionsEnabled] = useState(true);

  const [nick, setNick] = useState("");
  const [mail, setMail] = useState("");
  const [link, setLink] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submission = useRef<AbortController | null>(null);
  const [submitIssue, setSubmitIssue] = useState<"commentNotPublished" | "commentUnconfirmed" | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const loginButton = useRef<HTMLButtonElement>(null);
  const loginEmail = useRef<HTMLInputElement>(null);
  const emojiPanel = useRef<HTMLDivElement>(null);
  const emojiButton = useRef<HTMLButtonElement>(null);
  const nickInput = useRef<HTMLInputElement>(null);
  const mailInput = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const listHeader = useRef<HTMLDivElement>(null);
  const [reacting, setReacting] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [draftPath, setDraftPath] = useState<string>();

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

  // Keep fixed reader tools clear of mobile comment actions and the keyboard.
  useEffect(() => {
    const node = panel.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      node.toggleAttribute("data-in-view", entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [props.visible, props.enable]);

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
    const deadline = window.setTimeout(() => {
      controller.abort();
      focusEditor();
      toast.error(t("previewFailed"));
    }, 10_000);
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
    }).finally(() => window.clearTimeout(deadline));
    return () => {
      window.clearTimeout(deadline);
      controller.abort();
    };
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

  useEffect(() => {
    if (props.visible && draftPath === currentPath) saveDraft(currentPath, { content, replyTarget });
  }, [props.visible, currentPath, draftPath, content, replyTarget]);

  useEffect(() => {
    if (!focusId || loading) return;
    const message = panel.current?.querySelector<HTMLElement>(`.comment-message[data-comment-id="${focusId}"]`);
    if (message) {
      message.tabIndex = -1;
      message.addEventListener("blur", () => message.removeAttribute("tabindex"), { once: true });
      message.focus({ preventScroll: true });
      message.scrollIntoView({ block: "center" });
    }
    setFocusId(undefined);
  }, [focusId, loading]);

  const loadComments = useCallback(
    async ({ page: targetPage, sortBy: targetSort, size = config.pageSize || 10, focusId }: CommentRequest) => {
      if (!props.visible) return;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const { signal } = controller;
      setLoading(true);
      setFailedRequest(null);
      let count: number | undefined;
      try {
        const json = await getReaderJson(
          `/api/comment?path=${encodeURIComponent(currentPath)}&page=${targetPage}&pageSize=${size}&sortBy=${targetSort}`,
          signal, authHeaders(),
        );
        if (!Array.isArray(json.data)) throw new Error("Invalid comment list");
        if (signal.aborted) return;
        setComments(json.data);
        setPage(targetPage);
        setSortBy(targetSort);
        setFocusId(focusId);
        // The list includes all visible replies, even when the current page has only one root.
        if (Number.isSafeInteger(json.count) && json.count >= 0) count = json.count;
        setTotalPages(Number(json.totalPages || 1));
      } catch {
        if (signal.aborted) return;
        setFailedRequest({ page: targetPage, sortBy: targetSort, size, focusId });
      } finally {
        if (!signal.aborted) setLoading(false);
      }
      const total = count ?? (await fetchCommentCounts([currentPath], signal))[0];
      if (signal.aborted) return;
      // A failed sort or page change doesn't invalidate the last known total.
      setTotalCount(previous =>
        total === COUNT_UNAVAILABLE && typeof previous === "number" ? previous : total
      );
    },
    [props.visible, currentPath, config.pageSize],
  );

  // A link from the feed can arrive before the dynamic comment bundle mounts.
  useEffect(() => {
    if (props.visible && window.location.hash === "#vanblog-comment-list" && window.scrollY < 2) {
      listHeader.current?.focus({ preventScroll: true });
      listHeader.current?.scrollIntoView({ block: "start" });
    }
  }, [props.visible, currentPath]);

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
    const controller = new AbortController();
    const { signal } = controller;
    if (!props.visible) {
      const raf = window.requestAnimationFrame(() => populateCommentCounts(signal));
      return () => {
        window.cancelAnimationFrame(raf);
        controller.abort();
      };
    }

    setLoading(true);
    setPage(1);
    setTotalPages(1);
    setComments([]);
    setTotalCount(null);
    const draft = readDraft(currentPath);
    setSubmitIssue(null);
    setSubmitting(false);
    setContent(draft?.content ?? "");
    setReplyTarget(draft?.replyTarget ?? null);
    setDraftPath(currentPath);
    setShowPreview(false);
    getReaderJson("/api/comment/config", signal)
      .then((json) => json?.data as CommentConfig | undefined)
      .catch(() => undefined)
      .then((settings) => {
        if (signal.aborted) return;
        const next = settings || { pageSize: 10 };
        setConfig(next);
        void loadComments({
          page: draft?.replyTarget?.page ?? 1,
          sortBy: draft?.replyTarget?.sortBy ?? "insertedAt_desc",
          size: next.pageSize || 10,
        });
      });

    loadAuthUser();
    loadReactions();
    return () => {
      controller.abort();
      request.current?.abort();
      submission.current?.abort();
      submission.current = null;
    };
  }, [props.enable, props.visible, currentPath]);

  useEffect(() => {
    if (!showEmoji) return;
    const dismiss = (event: Event) => {
      if (!emojiPanel.current?.contains(event.target as Node)) setShowEmoji(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [showEmoji]);

  const focusEditor = (caret?: number) => {
    setShowPreview(false);
    setShowEmoji(false);
    requestAnimationFrame(() => {
      const field = textarea.current;
      if (!field) return;
      field.focus();
      if (caret !== undefined) field.setSelectionRange(caret, caret);
    });
  };

  const insertEmoji = (emoji: string) => {
    const field = textarea.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    setContent(content.slice(0, start) + emoji + content.slice(end));
    focusEditor(start + emoji.length);
  };

  const requireEmail = Boolean(config.requireEmail || config.requiredMeta?.includes("mail"));
  const loginRequired = Boolean(config.forceLoginComment && !authUser);
  const limit = Number(config.wordLimit) || 0;
  const overLimit = limit > 0 && content.trim().length > limit;
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (loginRequired) {
      setAuthModalMode("login");
      toast.error(t("needLogin"));
      return;
    }
    if (overLimit) {
      focusEditor();
      toast.error(tf("commentTooLong", { n: limit }));
      return;
    }
    if (!content.trim()) {
      focusEditor();
      toast.error(t("needContent"));
      return;
    }
    const submitNick = authUser?.nick || authUser?.displayName || nick.trim();
    const submitMail = authUser?.mail || authUser?.email || mail.trim();
    if (!submitNick) {
      nickInput.current?.focus();
      toast.error(t("needNick"));
      return;
    }
    if (!authUser && requireEmail && !submitMail) {
      mailInput.current?.focus();
      toast.error(t("needMail"));
      return;
    }

    setSubmitting(true);
    setSubmitIssue(null);
    const controller = new AbortController();
    submission.current = controller;
    const deadline = window.setTimeout(() => controller.abort(), 20_000);
    try {
      if (!authUser && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            COMMENT_PROFILE_KEY,
            JSON.stringify({ nick: submitNick, mail: submitMail, link: link.trim() }),
          );
        } catch {
          // Saving a guest profile is optional.
        }
      }
      const res = await fetch("/api/comment", {
        method: "POST",
        signal: controller.signal,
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
      if (submission.current !== controller) return;
      window.clearTimeout(deadline);
      if (!res.ok || json.errno) {
        toast.error(json?.message || json?.errmsg || t("commentFailed"));
        return;
      }
      const status = json.data?.status;
      if (status !== "approved" && status !== "waiting") {
        setSubmitIssue(status === "spam" ? "commentNotPublished" : "commentUnconfirmed");
        focusEditor();
        return;
      }
      setShowEmoji(false);
      setContent("");
      setReplyTarget(null);
      setShowPreview(false);
      if (status === "waiting") {
        toast.success(t("commentPending"));
      } else {
        toast.success(t("commentSuccess"));
      }
      await loadComments({
        page: replyTarget?.page ?? 1,
        sortBy: replyTarget?.sortBy ?? sortBy,
        focusId: replyTarget && json.data?.status === "approved" && Number.isSafeInteger(json.data.id)
          ? json.data.id : undefined,
      });
    } catch {
      // An interrupted POST may have arrived. Never retry a write automatically.
      if (submission.current === controller) {
        setSubmitIssue("commentUnconfirmed");
        focusEditor();
      }
    } finally {
      window.clearTimeout(deadline);
      if (submission.current === controller) {
        submission.current = null;
        setSubmitting(false);
      }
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
      } else {
        toast.error(t("commentActionFailed"));
      }
    } catch {
      toast.error(t("commentActionFailed"));
    }
  };

  const handleReaction = async (index: number) => {
    setReacting(true);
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
      if (!res.ok || !Array.isArray(json?.data?.items)) throw new Error("Invalid reaction");
      setReactions(json.data.items);
    } catch {
      toast.error(t("commentActionFailed"));
    } finally {
      setReacting(false);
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
      focusEditor();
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

  const reply = (item: CommentItem) => {
    setReplyTarget({ id: item.id, rid: item.rid || item.id, nick: item.nick, page, sortBy });
    if (loginRequired) {
      setAuthModalMode("login");
      loginEmail.current?.focus();
    } else {
      focusEditor();
    }
  };

  const changePage = (target: number) => {
    void loadComments({ page: target, sortBy });
    listHeader.current?.focus({ preventScroll: true });
    listHeader.current?.scrollIntoView({ block: "start" });
  };

  return (
    <section ref={panel} id="waline" className="vanblog-comment card-shadow" aria-label={t("commentHeading")}>
      {reactionsEnabled && reactions.length > 0 && (
        <div className="comment-reactions">
          {reactions.map((r) => (
            <button type="button" key={r.index} onClick={() => handleReaction(r.index)}
              disabled={reacting} aria-pressed={r.active} aria-label={t("commentReaction") + " " + r.emoji}>
              <span>{r.emoji}</span>{r.count}
            </button>
          ))}
        </div>
      )}

      <div className="comment-heading">
        <h2>{t("commentHeading")}</h2>
        {!authUser && (
          <button type="button" ref={loginButton} aria-expanded={!!authModalMode}
            onClick={() => authModalMode ? closeLogin() : setAuthModalMode("login")}>
            <CommentIcon name="person" />{t("loginOrRegister")}
          </button>
        )}
        {authUser && (
          <div className="comment-account">
            <span>{authUser.nick || authUser.displayName}</span>
            {authUser.isAdmin && <span className="comment-badge">{t("authorBadge")}</span>}
            <button type="button" onClick={handleLogout}>{t("logout")}</button>
          </div>
        )}
      </div>

      {authModalMode && (
        <div className="comment-auth">
          <div className="flex items-center justify-between mb-3">
            <span className="font-semibold">
              {authModalMode === "register" ? t("registerTitle") : t("loginTitle")}
            </span>
            <button
              type="button"
              aria-label={t("closeLogin")}
              onClick={closeLogin}
              className="comment-close"
            >
              <CommentIcon name="close" />
            </button>
          </div>
          <form onSubmit={handleAuthSubmit} className="space-y-2.5">
            {authModalMode === "register" && (
              <input
                type="text"
                required
                value={authDisplayName}
                onChange={(e) => setAuthDisplayName(e.target.value)}
                aria-label={t("displayNameLabel")} placeholder={t("displayNameLabel")}
              />
            )}
            <input
              type="email"
              required
              ref={loginEmail}
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              aria-label={t("emailLabel")} placeholder={t("emailLabel")}
            />
            <input
              type="password"
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              aria-label={t("passwordLabel")} placeholder={t("passwordLabel")}
            />
            {authModalMode === "register" && (
              <input
                type="text"
                value={authSiteUrl}
                onChange={(e) => setAuthSiteUrl(e.target.value)}
                aria-label={t("siteUrlLabel")} placeholder={t("siteUrlLabel")}
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  setAuthModalMode(authModalMode === "login" ? "register" : "login")
                }
                className="comment-switch"
              >
                {authModalMode === "login" ? t("switchToRegister") : t("switchToLogin")}
              </button>
              <button type="submit" className="comment-primary">
                {authModalMode === "register" ? t("registerBtn") : t("loginBtn")}
              </button>
            </div>
          </form>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        {...({
          toolname: "post_comment",
          tooldescription: "Submit a comment on the current VanBlog article",
        } as any)}
        className="comment-form"
      >
        {replyTarget && (
          <div className="comment-target" role="status">
            <span>{tf("replyingTo", { nick: replyTarget.nick })}</span>
            <button type="button" onClick={() => {
              setReplyTarget(null);
              if (loginRequired) loginButton.current?.focus();
              else focusEditor();
            }}>{t("cancelReply")}</button>
          </div>
        )}
        {loginRequired ? (
          <p className="comment-notice">{t("forceLoginNotice")}</p>
        ) : (
          <>
            {!authUser && (
              <div className="comment-profile">
                <label>
                  <CommentIcon name="person" />
                  <input ref={nickInput} type="text" autoComplete="nickname" aria-required="true"
                    value={nick} onChange={(e) => setNick(e.target.value)}
                    aria-label={t("commentName")} placeholder={t("nickPlaceholder")} />
                </label>
                <label>
                  <CommentIcon name="mail" />
                  <input ref={mailInput} type="email" autoComplete="email" aria-required={requireEmail}
                    value={mail} onChange={(e) => setMail(e.target.value)}
                    aria-label={t("commentEmail")}
                    title={requireEmail ? t("mailPlaceholderRequired") : t("mailPlaceholderOptional")}
                    placeholder={requireEmail ? t("mailPlaceholderRequired") : t("mailOptional")} />
                </label>
                <label>
                  <CommentIcon name="link" />
                  <input type="text" inputMode="url" autoComplete="url"
                    value={link} onChange={(e) => setLink(e.target.value)}
                    aria-label={t("commentWebsite")} placeholder={t("websitePlaceholder")} />
                </label>
              </div>
            )}
            {showPreview ? (
              <div className="comment-preview comment-text markdown-body" aria-busy={preview === null}
                dangerouslySetInnerHTML={{ __html: preview || "…" }} />
            ) : (
              <textarea ref={textarea} id="vanblog-comment-textarea" rows={3}
                value={content} onChange={(e) => {
                  setContent(e.target.value);
                  setSubmitIssue(null);
                }}
                placeholder={replyTarget ? tf("commentPlaceholderReply", { nick: replyTarget.nick }) : t("commentPlaceholder")}
                aria-label={t("commentBody")} aria-required="true" aria-invalid={overLimit}
                readOnly={submitting} />
            )}
            {limit > 0 && (
              <div className="comment-limit" data-over={overLimit}>
                {content.trim().length}/{limit}
              </div>
            )}
            <div className="comment-toolbar">
              <div className="comment-emoji" ref={emojiPanel} onKeyDown={(e) => {
                if (showEmoji && e.key === "Escape") {
                  setShowEmoji(false);
                  emojiButton.current?.focus();
                }
              }}>
                <button type="button" aria-expanded={showEmoji} ref={emojiButton}
                  aria-label={t("emoji")} title={t("emoji")} disabled={showPreview || submitting}
                  onClick={() => setShowEmoji(!showEmoji)}>
                  <CommentIcon name="smile" /><span>{t("emoji")}</span>
                </button>
                {showEmoji && (
                  <div className="comment-picker">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button key={emoji} type="button" onClick={() => insertEmoji(emoji)}>{emoji}</button>
                    ))}
                  </div>
                )}
              </div>
              <button type="button" className="comment-preview-toggle"
                aria-label={showPreview ? t("closePreview") : t("preview")}
                title={showPreview ? t("closePreview") : t("preview")}
                aria-pressed={showPreview} disabled={submitting || (!content.trim() && !showPreview)}
                onClick={() => showPreview ? focusEditor() : setShowPreview(true)}>
                <CommentIcon name="eye" /><span>{showPreview ? t("closePreview") : t("preview")}</span>
              </button>
              <button type="submit" disabled={submitting} className="comment-primary">
                {submitting ? t("submitting") : t("submitComment")}
              </button>
            </div>
          </>
        )}
        {submitIssue && <p role="alert" className="comment-submit-issue">{t(submitIssue)}</p>}
      </form>

      <div id="vanblog-comment-list" className="comment-list-heading" ref={listHeader} tabIndex={-1}>
        <h2>{tf("commentCount", { n: formatCountDisplay(totalCount) })}</h2>
        <div className="comment-sort">
          <button type="button" onClick={() => loadComments({ page: 1, sortBy: "insertedAt_desc" })}
            aria-pressed={sortBy === "insertedAt_desc"}>{t("sortLatest")}</button>
          <button type="button" onClick={() => loadComments({ page: 1, sortBy: "like_desc" })}
            aria-pressed={sortBy === "like_desc"}>{t("sortHottest")}</button>
        </div>
      </div>
      {loading ? (
        <div role="status" className="comment-notice">{t("loadingComments")}</div>
      ) : failedRequest ? (
        <div role="alert" className="comment-notice">
          {t("commentLoadError")}
          <button type="button" className="ml-2 underline" onClick={() => loadComments(failedRequest)}>{t("retry")}</button>
        </div>
      ) : comments.length === 0 ? (
        <div className="comment-notice">{t("noCommentsYet")}</div>
      ) : (
        comments.map((item) => (
          <CommentThread key={item.id} item={item} onLike={handleLike} onReply={reply} />
        ))
      )}
      {totalPages > 1 && (
        <div className="comment-pages">
          <button type="button" disabled={page <= 1 || loading} onClick={() => changePage(page - 1)}>
            {t("prevPage")}
          </button>
          <span>{page} / {totalPages}</span>
          <button type="button" disabled={page >= totalPages || loading} onClick={() => changePage(page + 1)}>
            {t("nextPage")}
          </button>
        </div>
      )}
      <a href="#top" className="comment-back-top">{t("backTop")}</a>
    </section>
  );
}
