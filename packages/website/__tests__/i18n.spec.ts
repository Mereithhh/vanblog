import { describe, expect, it } from "vitest";
import { resolveLocale, t, tf, translateMenuName, SUPPORTED_LOCALES } from "../utils/i18n";

describe("website i18n", () => {
  it("defaults to zh-CN and resolves en/zh-TW variants", () => {
    expect(resolveLocale(undefined)).toBe("zh-CN");
    expect(resolveLocale("")).toBe("zh-CN");
    expect(resolveLocale("en")).toBe("en");
    expect(resolveLocale("en-US")).toBe("en");
    expect(resolveLocale("zh-TW")).toBe("zh-TW");
    expect(resolveLocale("zh-Hant")).toBe("zh-TW");
    expect(SUPPORTED_LOCALES.map((l) => l.code)).toEqual(["zh-CN", "en", "zh-TW"]);
  });

  it("translates core UI keys across zh-CN, zh-TW, and en", () => {
    expect(t("readMore", "zh-CN")).toBe("阅读全文");
    expect(t("readMore", "zh-TW")).toBe("閱讀全文");
    expect(t("readMore", "en")).toBe("Read More");
    expect(t("updatedAtLabel", "zh-CN")).toBe("更新于");
    expect(t("updatedAtLabel", "zh-TW")).toBe("更新於");
    expect(t("updatedAtLabel", "en")).toBe("Updated");
    expect(t("submitComment", "en")).toBe("Post Comment");
    expect(tf("commentCount", { n: 5 }, "zh-CN")).toBe("5 条评论");
    expect(tf("commentCount", { n: 5 }, "en")).toBe("5 Comments");
  });

  it("translates default menu names while keeping custom names intact", () => {
    expect(translateMenuName("首页", "en")).toBe("Home");
    expect(translateMenuName("时间线", "en")).toBe("Archives");
    expect(translateMenuName("时间线", "zh-TW")).toBe("時間線");
    expect(translateMenuName("首页", "zh-CN")).toBe("首页");
    expect(translateMenuName("Custom Page", "en")).toBe("Custom Page");
  });
});
