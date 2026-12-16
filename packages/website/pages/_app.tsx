import "../styles/globals.css";
import "../styles/side-bar.css";
import "../styles/toc.css";
import "../styles/var.css";
import "../styles/github-markdown.css";
import "../styles/tip-card.css";
import "../styles/loader.css";
import "../styles/scrollbar.css";
import "../styles/custom-container.css";
import "../styles/code-light.css";
import "../styles/code-dark.css";
import "../styles/zoom.css";
import "../styles/reader.css";
import "../styles/journal.css";
import "../styles/editions.css";
import "../styles/studio.css";
import "../styles/comments.css";
import type { AppProps } from "next/app";
import { GlobalContext, GlobalState } from "../utils/globalContext";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { getPageview, updatePageview } from "../api/pageview";
import Head from "next/head";
import { SiteTimeZone } from "../utils/siteDate";
import { LocaleProvider } from "../utils/localeContext";

function MyApp({ Component, pageProps }: AppProps) {
  const { current } = useRef({ hasInit: false });

  const [globalState, setGlobalState] = useState<GlobalState>({
    viewer: 0,
    visited: 0,
  });

  const router = useRouter();
  const reloadViewer = useCallback(
    async (reason: string) => {
      const pathname = window.location.pathname;
      if (window.localStorage.getItem("noViewer")) {
        const { viewer, visited } = await getPageview(pathname)
        setGlobalState({ ...globalState, viewer: viewer, visited: visited });
        return;
      } else {
        console.log("[更新访客]", reason, pathname);
        const { viewer, visited } = await updatePageview(pathname);
        setGlobalState({ ...globalState, viewer: viewer, visited: visited });
      }

    },
    [globalState, setGlobalState]
  );
  const handleRouteChange = (
    url: string,
    { shallow }: { shallow: boolean }
  ) => {
    reloadViewer(`页面跳转`);
  };
  useEffect(() => {
    if (!current.hasInit) {
      current.hasInit = true;
      reloadViewer("初始化");
      router.events.on("routeChangeComplete", handleRouteChange);
    }
  }, [current, reloadViewer]);

  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        />
      </Head>
      <LocaleProvider defaultLocale={(pageProps as any)?.layoutProps?.siteLanguage}>
        <GlobalContext.Provider
          value={{ state: globalState, setState: setGlobalState }}
        >
          <SiteTimeZone.Provider value={pageProps?.layoutProps?.timeZone || "UTC"}>
            <Component {...pageProps} />
          </SiteTimeZone.Provider>
        </GlobalContext.Provider>
      </LocaleProvider>
    </>
  );
}

export default MyApp;
