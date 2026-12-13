import { SUPPORTED_LOCALES, SiteLocale } from "../../utils/i18n";
import { useLocale } from "../../utils/localeContext";

const CYCLE: SiteLocale[] = ["zh-CN", "en", "zh-TW"];

export default function LocaleButton() {
  const { locale, setLocale, t } = useLocale();
  const current = SUPPORTED_LOCALES.find((l) => l.code === locale) || SUPPORTED_LOCALES[0];

  const handleCycle = () => {
    const idx = CYCLE.indexOf(locale);
    const next = CYCLE[(idx + 1) % CYCLE.length];
    setLocale(next);
  };

  return (
    <button
      type="button"
      onClick={handleCycle}
      title={`${t("switchLanguage")} (${current.label})`}
      aria-label={`${t("switchLanguage")} (${current.label})`}
      data-vanblog-locale-switcher=""
      className="flex items-center justify-center px-2 mx-1 text-xs font-medium text-gray-600 dark:text-dark hover:text-gray-900 dark:hover:text-dark-hover rounded border border-transparent hover:border-gray-300 dark:hover:border-nav-dark transition cursor-pointer select-none"
      style={{ height: 28, alignSelf: "center" }}
    >
      {current.shortLabel}
    </button>
  );
}
