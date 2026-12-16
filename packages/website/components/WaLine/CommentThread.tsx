import { useState } from "react";
import { useLocale } from "../../utils/localeContext";
import CommentIcon from "./Icon";

export interface CommentItem {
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

function Avatar({ nick, avatar }: Pick<CommentItem, "nick" | "avatar">) {
  const [failed, setFailed] = useState("");
  return (
    <span className="comment-avatar" aria-hidden="true">
      {Array.from(nick?.trim() || "?")[0].toUpperCase()}
      {avatar && failed !== avatar && (
        <img src={avatar} alt="" loading="lazy" onError={() => setFailed(avatar)} />
      )}
    </span>
  );
}

type Props = {
  item: CommentItem;
  onLike: (id: number) => Promise<void>;
  onReply: (item: CommentItem) => void;
};

function Message({ item, onLike, onReply }: Props) {
  const { t, tf } = useLocale();
  const [liking, setLiking] = useState(false);
  // Imported Waline replies can already start with a linked @name.
  const mention = item.replyTo && item.comment.match(/^\s*(?:<p>)?<a\b[^>]*>@([^<]+)<\/a>/i)?.[1];
  const device = [item.os, item.browser].filter(Boolean).join(" · ");

  return (
    <div className="comment-message" data-comment-id={item.id}>
      <Avatar nick={item.nick} avatar={item.avatar} />
      <div className="comment-byline">
        {item.link ? (
          <a href={item.link} target="_blank" rel="noopener noreferrer nofollow">{item.nick}</a>
        ) : <strong>{item.nick}</strong>}
        {item.isAdmin && <span className="comment-badge">{t("authorBadge")}</span>}
        {item.sticky && <span className="comment-badge">{t("stickyBadge")}</span>}
        {item.replyTo && mention !== item.replyTo && <span>{t("replyBtn")} @{item.replyTo}</span>}
      </div>
      <div className="comment-text markdown-body" dangerouslySetInnerHTML={{ __html: item.comment }} />
      <div className="comment-meta">
        <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()}>
          {formatRelativeTime(item.createdAt, t, tf)}
        </time>
        {device && <span className="comment-device">{device}</span>}
        <button type="button" className="comment-like" aria-label={t("commentLike")}
          aria-pressed={!!item.liked} disabled={liking}
          onClick={async () => {
            setLiking(true);
            try { await onLike(item.id); } finally { setLiking(false); }
          }}>
          <CommentIcon name="heart" />{item.like || 0}
        </button>
        <button type="button" onClick={() => onReply(item)}>
          <CommentIcon name="reply" />{t("replyBtn")}
        </button>
      </div>
    </div>
  );
}

export default function CommentThread({ item, ...actions }: Props) {
  return (
    <div className="comment-thread">
      <Message item={item} {...actions} />
      {!!item.children?.length && (
        <div className="comment-replies">
          {item.children.map((child) => <Message key={child.id} item={child} {...actions} />)}
        </div>
      )}
    </div>
  );
}
