export type CommentSort = "insertedAt_desc" | "like_desc";
export interface ReplyTarget {
  id: number;
  rid: number;
  nick: string;
  page: number;
  sortBy: CommentSort;
}

interface CommentDraft {
  content: string;
  replyTarget: ReplyTarget | null;
}

const key = (path: string) => "vanblog_comment_draft:" + path;
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;

export function readDraft(path: string): CommentDraft | null {
  try {
    const saved = sessionStorage.getItem(key(path));
    if (!saved) return null;
    const { content, replyTarget: target } = JSON.parse(saved);
    if (typeof content !== "string") return null;
    const valid = target && positive(target.id) && positive(target.rid)
      && positive(target.page) && typeof target.nick === "string"
      && (target.sortBy === "like_desc" || target.sortBy === "insertedAt_desc");
    return { content, replyTarget: valid ? target : null };
  } catch {
    return null;
  }
}

export function saveDraft(path: string, { content, replyTarget }: CommentDraft) {
  try {
    if (content) sessionStorage.setItem(key(path), JSON.stringify({ content, replyTarget }));
    else sessionStorage.removeItem(key(path));
  } catch {
    // Private browsing and quota limits must not block editing or posting.
  }
}
