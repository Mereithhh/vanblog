import Head from "next/head";
import { useLocale } from "../utils/localeContext";
import { ReleaseBar, releaseInit, releasePath } from "./ReleaseBar";

export function DemoRelease({ sidebar }: { sidebar: boolean }) {
  const { t, locale } = useLocale();
  return (
    <>
      <Head>
        <script key="vb-release-init" dangerouslySetInnerHTML={{ __html: releaseInit }} />
      </Head>
      <ReleaseBar
        sidebar={sidebar}
        href={`https://vanblog.mereith.com${locale === "en" ? "/en" : ""}${releasePath}`}
        label={t("readerUpdate")}
        closeLabel={t("closeUpdate")}
      />
    </>
  );
}

// Self-hosted demos keep their original sign-in instructions.
export function DemoNotice() {
  const { t } = useLocale();
  return (
    <aside className="mx-auto mb-4 max-w-5xl border-l-2 border-blue-500 px-4 py-2 text-sm leading-6 text-gray-700 dark:text-gray-200">
      {t("demoHint")}{" "}
      <a className="underline underline-offset-4" href="/admin/user/login">{t("tryAdmin")} →</a>
    </aside>
  );
}
