import { afterEach, describe, expect, it, vi } from "vitest";
import { getArticleByIdOrPathname, getArticleByIdOrPathnameWithPassword } from "../api/getArticles";
import { getArticleViewer } from "../api/getArticleViewer";

describe("public article requests", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends the same path segment for the reader, unlock request and view count", async () => {
    const fetch = vi.fn().mockImplementation(() => Response.json({
      statusCode: 200, data: { article: { id: 1 }, viewer: 5 },
    }));
    vi.stubGlobal("fetch", fetch);
    const slug = "读者 #1?+";
    await getArticleByIdOrPathname(slug);
    await getArticleByIdOrPathnameWithPassword(slug, "example");
    await getArticleViewer(slug);
    const urls = fetch.mock.calls.map(([path]) => new URL(path, "https://example.org"));
    expect(urls.map(url => url.pathname.split("/").pop())).toEqual(Array(3).fill(encodeURIComponent(slug)));
    expect(urls.every(url => !url.search && !url.hash)).toBe(true);
  });

  it("distinguishes a missing article from a temporary error during revalidation", async () => {
    vi.stubEnv("isBuild", "");
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ statusCode: 200, data: {} })));
    await expect(getArticleByIdOrPathname("missing")).resolves.toBeNull();
    await expect(getArticleByIdOrPathname("busy")).rejects.toThrow("503");
    await expect(getArticleByIdOrPathname("broken")).rejects.toThrow("Invalid article response");
  });
});
