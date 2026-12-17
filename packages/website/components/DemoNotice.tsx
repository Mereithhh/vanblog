import { useLocale } from "../utils/localeContext";

export function DemoNotice({ baseUrl }: { baseUrl?: string }) {
  const { t, locale } = useLocale();
  const officialDemo = /^https:\/\/blog-demo\.mereith\.com\/?$/i.test(baseUrl || "");
  return (
    <aside className="mx-auto mb-4 max-w-5xl border-l-2 border-blue-500 px-4 py-2 text-sm leading-6 text-gray-700 dark:text-gray-200">
      {officialDemo && (
        <a
          className="mb-2 flex flex-wrap items-center gap-x-3 rounded-lg bg-blue-50 px-3 py-2 text-blue-800 hover:underline dark:bg-blue-950 dark:text-blue-200"
          href={`https://vanblog.mereith.com${locale === "en" ? "/en" : ""}/blog/vanblog-2-8-1`}
        >
          <strong>{t("latestUpdate")} · v2.8.1</strong>
          <span>{t("readerUpdate")} →</span>
        </a>
      )}
      {t("demoHint")}{" "}
      <a className="underline underline-offset-4" href="/admin/user/login">{t("tryAdmin")} →</a>
    </aside>
  );
}
