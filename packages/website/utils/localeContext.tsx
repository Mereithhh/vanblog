import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { resolveLocale, SiteLocale, t as translateKey, tf as formatKey, translateMenuName } from "./i18n";

export const WEBSITE_LOCALE_STORAGE_KEY = "vanblog_site_locale";

export interface LocaleContextValue {
  hasProvider?: boolean;
  locale: SiteLocale;
  setLocale: (next: SiteLocale) => void;
  t: (key: string) => string;
  tf: (key: string, vars: Record<string, string | number>) => string;
  translateMenu: (name: string) => string;
}

const defaultCtx: LocaleContextValue = {
  hasProvider: false,
  locale: "zh-CN",
  setLocale: () => {},
  t: (key) => translateKey(key, "zh-CN"),
  tf: (key, vars) => formatKey(key, vars, "zh-CN"),
  translateMenu: (name) => name,
};

export const LocaleContext = createContext<LocaleContextValue>(defaultCtx);

export function LocaleProvider(props: {
  defaultLocale?: string;
  children: React.ReactNode;
}) {
  const parent = useContext(LocaleContext);
  if (parent.hasProvider) {
    return <>{props.children}</>;
  }
  return <LocaleProviderInner defaultLocale={props.defaultLocale}>{props.children}</LocaleProviderInner>;
}

function LocaleProviderInner(props: {
  defaultLocale?: string;
  children: React.ReactNode;
}) {
  const serverLocale = resolveLocale(props.defaultLocale);
  const [locale, setLocaleState] = useState<SiteLocale>(serverLocale);

  // Sync persisted visitor override strictly after hydration to avoid SSR mismatch
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(WEBSITE_LOCALE_STORAGE_KEY);
      if (saved === "zh-CN" || saved === "zh-TW" || saved === "en") {
        setLocaleState(saved);
      } else {
        setLocaleState(serverLocale);
      }
    } catch {
      setLocaleState(serverLocale);
    }
  }, [serverLocale]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
      (window as any).__VANBLOG_LOCALE__ = locale;
      window.dispatchEvent(new CustomEvent("vanblog:locale-change", { detail: { locale } }));
    }
  }, [locale]);

  const setLocale = useCallback((next: SiteLocale) => {
    const resolved = resolveLocale(next);
    setLocaleState(resolved);
    try {
      window.localStorage.setItem(WEBSITE_LOCALE_STORAGE_KEY, resolved);
    } catch {
      // ignore storage failure
    }
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      hasProvider: true,
      locale,
      setLocale,
      t: (key: string) => translateKey(key, locale),
      tf: (key: string, vars: Record<string, string | number>) => formatKey(key, vars, locale),
      translateMenu: (name: string) => translateMenuName(name, locale),
    }),
    [locale, setLocale]
  );

  return <LocaleContext.Provider value={value}>{props.children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
