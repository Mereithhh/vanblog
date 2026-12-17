import { useLocale } from "../utils/localeContext";
import styles from "./DemoNotice.module.css";

export function DemoNotice({ baseUrl }: { baseUrl?: string }) {
  const { t, locale } = useLocale();
  const officialDemo = /^https:\/\/blog-demo\.mereith\.com\/?$/i.test(baseUrl || "");
  const login = (
    <a className={officialDemo ? styles.login : "underline underline-offset-4"} href="/admin/user/login">
      {t("tryAdmin")} →
    </a>
  );

  if (!officialDemo) {
    return (
      <aside className="mx-auto mb-4 max-w-5xl border-l-2 border-blue-500 px-4 py-2 text-sm leading-6 text-gray-700 dark:text-gray-200">
        {t("demoHint")} {login}
      </aside>
    );
  }

  return (
    <aside className={styles.notice}>
      <a
        className={styles.release}
        href={`https://vanblog.mereith.com${locale === "en" ? "/en" : ""}/blog/vanblog-2-8-1`}
      >
        <strong>{t("latestUpdate")} · v2.8.1</strong>
        <span>{t("readerUpdate")} →</span>
      </a>
      <p>{t("demoHint")}</p>
      {login}
    </aside>
  );
}
