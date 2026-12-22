import Head from "next/head";
import { isOfficialDemo } from "../../utils/officialDemo";
import { inlineStyle } from "../../utils/inlineStyle";
import BackToTopBtn from "../BackToTop";
import NavBar from "../NavBar";
import { useEffect, useRef, useState } from "react";
import BaiduAnalysis from "../BaiduAnalysis";
import GaAnalysis from "../gaAnalysis";
import { motionHeader, type LayoutProps } from "../../utils/getLayoutProps";
import { RealThemeType, ThemeContext } from "../../utils/themeContext";
import { LocaleProvider, useLocale } from "../../utils/localeContext";
import { buildWebsiteJsonLd } from "../../utils/websiteJsonLd";
import { mountStorefrontWebMcp } from "../../utils/webmcp";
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

function WebMcpBridge(props: { setTheme: (t: RealThemeType) => void }) {
  const { setLocale } = useLocale();
  useEffect(() => {
    return mountStorefrontWebMcp({
      setLocale,
      toggleTheme: () => {
        const isDark = document.documentElement.classList.contains("dark");
        if (isDark) {
          document.documentElement.classList.remove("dark");
          document.documentElement.classList.add("light");
          localStorage.setItem("theme", "light");
          props.setTheme("light");
          return "light";
        }
        document.documentElement.classList.add("dark");
        document.documentElement.classList.remove("light");
        localStorage.setItem("theme", "dark");
        props.setTheme("dark");
        return "dark";
      },
    });
  }, [setLocale, props.setTheme]);
  return null;
}

export default function (props: {
  option: LayoutProps;
  title: string;
  description?: string;
  sideBar: any;
  journalHome?: boolean;
  announcement?: React.ReactNode;
  children: any;
}) {
  const demoLogin = Boolean(props.option.demo && !props.option.headlessCmsMode && isOfficialDemo(props.option.baseUrl));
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
      window.onbeforeunload = null;
    };
  }, []);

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

  const websiteJsonLd = JSON.stringify(
    buildWebsiteJsonLd({
      siteName: props.option.siteName,
      description: props.option.description,
      baseUrl: props.option.baseUrl,
      author: props.option.author,
      socials: props.option.socials,
      siteLanguage: props.option.siteLanguage,
    })
  ).replace(/</g, "\\u003c");

  return (
    <LocaleProvider defaultLocale={props.option.siteLanguage}>
      <WebMcpBridge setTheme={setTheme} />
      <Head>
        {(props.option.activeThemeLayout?.shell === "studio" || props.option.activeThemeId === "vanblog-v2") && (
          <link rel="stylesheet" href="/studio.css" />
        )}
        {props.option.activeThemeLayout?.shell === "gallery" && (
          <link rel="stylesheet" href="/gallery.css" />
        )}
        {props.option.activeThemeLayout?.shell === "motion" && (
          <link rel="stylesheet" href="/motion.css" />
        )}
        {props.journalHome && props.option.activeThemeLayout?.shell === "motion" && (
          <link rel="stylesheet" href={"/motion/" + motionHeader(props.option.activeThemeLayout.header) + ".css"} />
        )}
        <title>{props.title}</title>
        {/* The original demo stored its v1 welcome overlay in custom layout data. */}
        {props.option.demo && <style>{`#vb-demo-v1-ov { display: none !important; }`}</style>}
        <link rel="icon" href={props.option.favicon}></link>
        <meta name="description" content={props.description || props.option.description} />
        <meta name="robots" content="index, follow"></meta>
        <link
          rel="alternate"
          type="application/feed+json"
          title={`${props.option.siteName} JSON Feed`}
          href="/feed.json"
        />
        <link rel="alternate" type="text/plain" title="LLMs Directory" href="/llms.txt" />
        <script
          type="application/ld+json"
          id="vanblog-ssr-website-jsonld"
          dangerouslySetInnerHTML={{ __html: websiteJsonLd }}
        />
        {props.option.activeThemeCss ? (
          <style
            id="vanblog-active-theme-css"
            dangerouslySetInnerHTML={inlineStyle(props.option.activeThemeCss)}
          />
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
        {props.announcement}
        <NavBar
          layout={props.option.activeThemeLayout}
          journalHome={props.journalHome}
          siteDesc={props.option.siteDesc}
          openArticleLinksInNewWindow={
            props.option.openArticleLinksInNewWindow == "true"
          }
          showRSS={props.option.showRSS}
          defaultTheme={props.option.defaultTheme}
          showSubMenu={props.option.showSubMenu}
          headerLeftContent={props.option.headerLeftContent}
          subMenuOffset={props.option.subMenuOffset}
          demoLogin={demoLogin}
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
          demoLogin={demoLogin}
          showAdminButton={props.option.showAdminButton}
          siteName={props.option.siteName}
          logo={props.option.logo}
          logoDark={props.option.logoDark}
          showRSS={props.option.showRSS}
          menus={props.option.menus}
        />

        <main
          data-vanblog-theme={props.option.activeThemeId || "default"}
          data-vanblog-shell={props.option.activeThemeLayout?.shell || "classic"}
          className=" mx-auto  lg:px-6  md:py-4 py-2 px-2 md:px-4  text-gray-700 vanblog-main-grid"
        >
          <LayoutBody
            children={props.children}
            sideBar={props.sideBar}
            fullWidth={
              Boolean(props.option.activeThemeLayout?.shell) &&
              props.option.activeThemeLayout?.shell !== "classic" &&
              !props.sideBar
            }
          />
          <Footer
            ipcHref={props.option.ipcHref}
            ipcNumber={props.option.ipcNumber}
            since={props.option.since}
            version={props.option.version}
            gaBeianLogoUrl={props.option.gaBeianLogoUrl}
            gaBeianNumber={props.option.gaBeianNumber}
            gaBeianUrl={props.option.gaBeianUrl}
          />
        </main>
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
