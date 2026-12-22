import { afterEach, describe, expect, it, vi } from "vitest";
import { readDraft, saveDraft } from "../components/WaLine/draft";

const draft = {
  content: "回复内容",
  replyTarget: { id: 9, rid: 7, nick: "读者", page: 2, sortBy: "like_desc" as const },
};

describe("comment drafts", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps reply context per path and drops only the cleared article", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      setItem: (k: string, v: string) => store.set(k, v),
      getItem: (k: string) => store.get(k),
      removeItem: (k: string) => store.delete(k),
    });
    saveDraft("/post/1", draft);
    expect(readDraft("/post/1")).toEqual(draft);
    expect(readDraft("/post/10")).toBeNull();
    saveDraft("/post/10", { content: "单独的草稿", replyTarget: null });
    saveDraft("/post/1", { content: "", replyTarget: null });
    expect(readDraft("/post/1")).toBeNull();
    expect(readDraft("/post/10")?.content).toBe("单独的草稿");
  });

  it("retains the text without trusting a malformed reply target", () => {
    const invalid = { ...draft, replyTarget: { ...draft.replyTarget, page: -1 } };
    vi.stubGlobal("sessionStorage", { getItem: () => JSON.stringify(invalid) });
    expect(readDraft("/about")).toEqual({ content: draft.content, replyTarget: null });
  });

  it("allows editing when the browser blocks storage", () => {
    const blocked = () => { throw new Error("Storage is unavailable"); };
    vi.stubGlobal("sessionStorage", { getItem: blocked, setItem: blocked });
    expect(readDraft("/about")).toBeNull();
    expect(() => saveDraft("/about", draft)).not.toThrow();
  });
});
