import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it, vi } from "vitest";
import AlertCard from "../components/AlertCard";
import { SubTitle } from "../components/PostCard/title";
import { LocaleProvider } from "../utils/localeContext";
import { SiteTimeZone, siteDateFormatter } from "../utils/siteDate";
import { t } from "../utils/i18n";
import {
  articleAlertInstant,
  articleUpdatedDisplay,
  hasMeaningfulUpdate,
  isArticleOutdated,
} from "../utils/articleFreshness";

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: React.ReactNode }) =>
    createElement("a", { href: props.href }, props.children),
}));

(globalThis as { React?: typeof React }).React = React;

const NOW = Date.parse("2026-12-14T00:00:00.000Z");
const DAY = 86400000;
const ago = (days: number) => new Date(NOW - days * DAY);
const formatDate = siteDateFormatter("UTC");
const formatMinute = siteDateFormatter("UTC", "minute");

const subtitleProps = {
  type: "article" as const,
  catelog: "随笔",
  enableComment: "false" as const,
  id: "edited",
  openArticleLinksInNewWindow: false,
};

function renderSubtitle(
  createdAt: Date,
  updatedAt: Date,
  locale = "zh-CN",
  type: "article" | "about" | "overview" = "article",
) {
  return renderToStaticMarkup(
    createElement(SiteTimeZone.Provider, {
      value: "UTC",
      children: createElement(LocaleProvider, {
        defaultLocale: locale,
        children: createElement(SubTitle, {
          ...subtitleProps,
          type,
          createdAt,
          updatedAt,
        }),
      }),
    }),
  );
}

function renderAlert(
  createdAt: Date,
  updatedAt: Date,
  expirationDays?: number,
) {
  return renderToStaticMarkup(
    createElement(AlertCard, {
      showExpirationReminder: true,
      expirationDays,
      createdAt,
      updatedAt,
    }),
  );
}

/** Just past N whole days, so daysAgo() is exactly N for the rest of this test. */
function age(days: number) {
  return new Date(Date.now() - days * DAY - 60_000);
}

describe("article outdated alert uses updatedAt (#297)", () => {
  it("stays quiet when the last edit is inside the threshold, even if the post is old", () => {
    expect(isArticleOutdated(ago(2), ago(200), 30, NOW)).toBe(false);
    expect(isArticleOutdated(ago(30), ago(200), 30, NOW)).toBe(false);
    expect(isArticleOutdated(ago(31), ago(2), 30, NOW)).toBe(true);
  });

  it("falls back to createdAt when updatedAt is missing", () => {
    expect(articleAlertInstant(undefined, ago(80)).valueOf()).toBe(ago(80).valueOf());
    expect(articleAlertInstant(new Date(NaN), ago(80)).valueOf()).toBe(ago(80).valueOf());
    expect(isArticleOutdated(undefined, ago(80), 30, NOW)).toBe(true);
    expect(isArticleOutdated(new Date(NaN), ago(10), 30, NOW)).toBe(false);
  });

  it("honors the existing expiration day setting and keeps the default of 30", () => {
    expect(isArticleOutdated(ago(12), ago(12), 10, NOW)).toBe(true);
    expect(isArticleOutdated(ago(12), ago(12), 20, NOW)).toBe(false);
    expect(isArticleOutdated(ago(12), ago(400), undefined, NOW)).toBe(false);
    expect(isArticleOutdated(ago(31), ago(31), 0, NOW)).toBe(true);
  });

  it("renders the notice from the last edit, not the publish date", () => {
    const freshEdit = renderAlert(age(200), age(2), 30);
    expect(freshEdit).toBe("");

    const staleEdit = renderAlert(age(200), age(40), 30);
    expect(staleEdit).toContain("data-article-outdated");
    expect(staleEdit).toContain("编写于 200 天前");
    expect(staleEdit).toContain("最后修改于 40 天前");
    expect(staleEdit).not.toContain("最后修改于 200 天前");

    const untouched = renderAlert(age(200), age(200), 30);
    expect(untouched).toContain("编写于 200 天前，最后修改于 200 天前");

    const missingUpdate = renderToStaticMarkup(
      createElement(AlertCard, {
        showExpirationReminder: true,
        createdAt: age(80),
        updatedAt: new Date(NaN),
      }),
    );
    expect(missingUpdate).toContain("编写于 80 天前，最后修改于 80 天前");
  });
});

describe("article updated time (#297)", () => {
  it("shows an update only when updatedAt is at least a minute after createdAt", () => {
    const created = new Date("2024-06-01T12:00:00.000Z");
    expect(hasMeaningfulUpdate(created, created)).toBe(false);
    expect(hasMeaningfulUpdate(created, new Date("2024-06-01T12:00:59.000Z"))).toBe(false);
    expect(hasMeaningfulUpdate(created, new Date("2024-06-01T12:01:00.000Z"))).toBe(true);
    expect(hasMeaningfulUpdate(created, new Date("2024-05-01T12:00:00.000Z"))).toBe(false);
    expect(hasMeaningfulUpdate(created, undefined)).toBe(false);

    expect(
      articleUpdatedDisplay(
        created,
        new Date("2024-06-01T15:30:00.000Z"),
        formatDate,
        formatMinute,
      ),
    ).toBe("2024-06-01 15:30");
    expect(
      articleUpdatedDisplay(
        created,
        new Date("2024-06-03T15:30:00.000Z"),
        formatDate,
        formatMinute,
      ),
    ).toBe("2024-06-03");
    expect(
      articleUpdatedDisplay(created, created, formatDate, formatMinute),
    ).toBeNull();
  });

  it("labels meaningful article updates and the single about-page date in each locale", () => {
    expect(t("updatedAtLabel", "zh-CN")).toBe("更新于");
    expect(t("updatedAtLabel", "zh-TW")).toBe("更新於");
    expect(t("updatedAtLabel", "en")).toBe("Updated");

    const created = new Date("2024-06-01T12:00:00.000Z");
    const updated = new Date("2024-06-03T08:00:00.000Z");
    const zh = renderSubtitle(created, updated, "zh-CN");
    expect(zh).toContain("data-article-published");
    expect(zh).toContain("2024-06-01");
    expect(zh).toContain("data-article-updated");
    expect(zh).toContain("更新于 2024-06-03");

    expect(renderSubtitle(created, updated, "en")).toContain("Updated 2024-06-03");
    expect(renderSubtitle(created, updated, "zh-TW")).toContain("更新於 2024-06-03");

    const sameInstant = renderSubtitle(created, created);
    expect(sameInstant).toContain("2024-06-01");
    expect(sameInstant).not.toContain("data-article-updated");
    expect(sameInstant).not.toContain("更新于");

    const sameDay = renderSubtitle(created, new Date("2024-06-01T15:30:00.000Z"));
    expect(sameDay).toContain("更新于 2024-06-01 15:30");

    expect(renderSubtitle(created, updated, "zh-CN", "overview")).not.toContain(
      "data-article-updated",
    );
    for (const locale of ["zh-CN", "zh-TW", "en"]) {
      const about = renderSubtitle(created, updated, locale, "about");
      expect(about).toContain(`${t("updatedAtLabel", locale)} 2024-06-03`);
      expect(about).not.toContain("data-article-published");
      expect(about).not.toContain("2024-06-01");
      expect(about).not.toContain("vanblog-comment-list");
    }
  });

  it("passes the existing expiration day setting into the article page alert", () => {
    const src = readFileSync(
      path.join(__dirname, "../pages/post/[id].tsx"),
      "utf8",
    );
    expect(src).toMatch(/expirationDays=\{props\.layoutProps\.expirationDays\}/);
    const alert = readFileSync(
      path.join(__dirname, "../components/AlertCard/index.tsx"),
      "utf8",
    );
    expect(alert).toMatch(/isArticleOutdated\(\s*props\.updatedAt/);
  });
});
