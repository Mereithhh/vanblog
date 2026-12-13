import Head from "next/head";
import BackToTopBtn from "../BackToTop";
import NavBar from "../NavBar";
import { useEffect, useRef, useState } from "react";
import BaiduAnalysis from "../BaiduAnalysis";
import GaAnalysis from "../gaAnalysis";
import { LayoutProps } from "../../utils/getLayoutProps";
import { RealThemeType, ThemeContext } from "../../utils/themeContext";
import { LocaleProvider } from "../../utils/localeContext";
import CustomLayout from "../CustomLayout";
import { Toaster } from "react-hot-toast";
import Footer from "../Footer";
import NavBarMobile from "../NavBarMobile";
import LayoutBody from "../LayoutBody";

/**
 * Safely injects theme & plugin HTML/script snippets on the client after hydration
 * so `<script>` tags execute reliably with zero React SSR hydration mismatches.
 */
function injectHtmlSnippets(
  target: HTMLElement,
  snippets: string[],
  markerAttr: string
) {
  // Clean previous injected nodes
  target.querySelectorAll(`[${markerAttr}]`).forEach((el) => el.remove());

  for (const raw of snippets) {
    if (!raw || !raw.trim()) continue;
    const tpl = document.createElement("template");
    tpl.innerHTML = raw.trim();
    Array.from(tpl.content.childNodes).forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        if (el.tagName.toLowerCase() === "script") {
          const scriptEl = document.createElement("script");
          Array.from(el.attributes).forEach((attr) =>
            scriptEl.setAttribute(attr.name, attr.value)
          );
          scriptEl.setAttribute(markerAttr, "1");
          if (el.textContent) scriptEl.textContent = el.textContent;
          target.appendChild(scriptEl);
        } else {
          const clone = el.cloneNode(true) as HTMLElement;
          clone.setAttribute(markerAttr, "1");
          target.appendChild(clone);
        }
      }
    });
  }
}

export default function (props: {
  option: LayoutProps;
  title: string;
  sideBar: any;
  children: any;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { current } = useRef({ hasInit: false });
  const [theme, setTheme] = useState<RealThemeType>("auto-light");
  const handleClose = () => {
    localStorage.removeItem("saidHello");
  };

  useEffect(() => {
    if (!current.hasInit && !localStorage.getItem("saidHello")) {
      current.hasInit = true;
      localStorage.setItem("saidHello", "true");
      console.log("🚀 欢迎使用 VanBlog 博客系统");
      console.log("当前版本：", props?.option?.version || "未知");
      console.log("项目主页：", "https://vanblog.mereith.com");
      console.log("开源地址：", "https://github.com/Mereithhh/vanblog");
      window.onbeforeunload = handleClose;
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [props]);

  // Inject active theme head/script + enabled plugin head/bodyEnd slots
  useEffect(() => {
    if (typeof document === "undefined") return;
    const headSnippets: string[] = [];
    if (props.option.activeThemeHead) headSnippets.push(props.option.activeThemeHead);
    if (Array.isArray(props.option.pluginHeadHtml)) {
      headSnippets.push(...props.option.pluginHeadHtml);
    }
    const bodySnippets: string[] = [];
    if (props.option.activeThemeScript) {
      const s = props.option.activeThemeScript.trim();
      bodySnippets.push(s.startsWith("<script") ? s : `<script>${s}</script>`);
    }
    if (Array.isArray(props.option.pluginBodyEndHtml)) {
      bodySnippets.push(...props.option.pluginBodyEndHtml);
    }

    injectHtmlSnippets(document.head, headSnippets, "data-vanblog-runtime-head");
    injectHtmlSnippets(document.body, bodySnippets, "data-vanblog-runtime-body");

    return () => {
      document
        .querySelectorAll("[data-vanblog-runtime-head],[data-vanblog-runtime-body]")
        .forEach((el) => el.remove());
    };
  }, [
    props.option.activeThemeHead,
    props.option.activeThemeScript,
    props.option.pluginHeadHtml,
    props.option.pluginBodyEndHtml,
  ]);

  return (
    <LocaleProvider defaultLocale={props.option.siteLanguage}>
      <Head>
        <title>{props.title}</title>
        <link rel="icon" href={props.option.favicon}></link>
        <meta name="description" content={props.option.description}></meta>
        <meta name="robots" content="index, follow"></meta>
        {props.option.activeThemeCss ? (
          <style id="vanblog-active-theme-css">{props.option.activeThemeCss}</style>
        ) : null}
      </Head>
      <BackToTopBtn></BackToTopBtn>
      {props.option.baiduAnalysisID != "" &&
        process.env.NODE_ENV != "development" && (
          <BaiduAnalysis id={props.option.baiduAnalysisID}></BaiduAnalysis>
        )}

      {props.option.gaAnalysisID != "" &&
        process.env.NODE_ENV != "development" && (
          <GaAnalysis id={props.option.gaAnalysisID}></GaAnalysis>
        )}
      <ThemeContext.Provider
        value={{
          setTheme,
          theme,
        }}
      >
        <Toaster />
        <NavBar
          openArticleLinksInNewWindow={
            props.option.openArticleLinksInNewWindow == "true"
          }
          showRSS={props.option.showRSS}
          defaultTheme={props.option.defaultTheme}
          showSubMenu={props.option.showSubMenu}
          headerLeftContent={props.option.headerLeftContent}
          subMenuOffset={props.option.subMenuOffset}
          showAdminButton={props.option.showAdminButton}
          menus={props.option.menus}
          siteName={props.option.siteName}
          logo={props.option.logo}
          categories={props.option.categories}
          isOpen={isOpen}
          setOpen={setIsOpen}
          logoDark={props.option.logoDark}
          showFriends={props.option.showFriends}
        ></NavBar>
        <NavBarMobile
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          showAdminButton={props.option.showAdminButton}
          showFriends={props.option.showFriends}
          menus={props.option.menus}
        />

        <div className=" mx-auto  lg:px-6  md:py-4 py-2 px-2 md:px-4  text-gray-700 vanblog-main-grid">
          <LayoutBody children={props.children} sideBar={props.sideBar} />
          <Footer
            ipcHref={props.option.ipcHref}
            ipcNumber={props.option.ipcNumber}
            since={props.option.since}
            version={props.option.version}
            gaBeianLogoUrl={props.option.gaBeianLogoUrl}
            gaBeianNumber={props.option.gaBeianNumber}
            gaBeianUrl={props.option.gaBeianUrl}
          />
        </div>
      </ThemeContext.Provider>
      {props.option.enableCustomizing == "true" && (
        <CustomLayout
          customCss={props.option.customCss}
          customHtml={props.option.customHtml}
          customScript={props.option.customScript}
          customHead={props.option.customHead}
        />
      )}
    </LocaleProvider>
  );
}
