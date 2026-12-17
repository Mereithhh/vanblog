import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReaderHead } from "../utils/readerStyles";

vi.mock("node:fs", async original => {
  const fs = await original<typeof import("node:fs")>();
  return {
    ...fs,
    readFileSync(file: string, ...args: any[]) {
      const match = String(file).match(/\.next[/\\]static[/\\]css[/\\]([a-f0-9]+)\.css$/);
      if (!match) return (fs.readFileSync as any)(file, ...args);
      switch (match[1]) {
        case "aa": return "body{color:black}";
        case "bb": return ".post{background:url(/_next/static/media/test.svg)}";
        case "cc": return ".post{background:url(../image.svg)}";
        case "dd": return "/* </style> */";
        case "ee": return " ".repeat(200 * 1024);
        default: throw new Error("chunk unavailable");
      }
    },
  };
});

function links(page = "bb", prefix = "") {
  vi.stubEnv("NODE_ENV", "production");
  const head = new ReaderHead({ nonce: "test" });
  head.context = {
    assetPrefix: prefix, assetQueryString: "", dynamicImports: [],
  } as typeof head.context;
  const sharedFiles = ["static/css/aa.css"];
  const pageFiles = ["static/css/" + page + ".css"];
  return head.getCssLinks({ sharedFiles, pageFiles, allFiles: [...sharedFiles, ...pageFiles] });
}

describe("production reader styles", () => {
  beforeEach(() => {
    vi.stubGlobal("React", React);
    for (const name of ["isBuild", "VAN_BLOG_INLINE_CSS", "VAN_BLOG_CDN_URL"]) vi.stubEnv(name, "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("keeps global styles active and lets Next manage route styles by href", () => {
    const styles = links();
    expect(styles.map(tag => tag.type)).toEqual(["style", "style"]);
    expect(styles[0].props["data-n-href"]).toBeUndefined();
    expect(styles[1].props["data-n-href"]).toBe("/_next/static/css/bb.css");
    expect(styles[1].props.nonce).toBe("test");
  });

  it("retains remote, missing, relative, unsafe and oversized stylesheets", () => {
    for (const id of ["cc", "dd", "ee", "ff"]) {
      expect(links(id).some(tag => tag.props.rel === "stylesheet" &&
        tag.props.href === "/_next/static/css/" + id + ".css")).toBe(true);
    }
    expect(links("bb", "https://cdn.example.org").every(tag => tag.type === "link")).toBe(true);
  });

  it.each([["VAN_BLOG_INLINE_CSS", "false"], ["isBuild", "t"], ["VAN_BLOG_CDN_URL", "https://cdn.example.org"]])(
    "leaves the original links and preloads when %s is set", (key, value) => {
      vi.stubEnv(key, value);
      expect(links().map(tag => tag.props.rel)).toEqual(["preload", "stylesheet", "preload", "stylesheet"]);
    },
  );
});
