import { useState, useEffect } from "react";
import { compileMarkdown, type ReaderHtml } from "../components/Markdown/compile";
import { resolveLocale } from "../utils/i18n";
import { LinkItem } from "../api/getAllData";
import AuthorCard, { AuthorCardProps } from "../components/AuthorCard";
import Layout from "../components/Layout";
import LinkCard from "../components/LinkCard";
import StaticMarkdown from "../components/Markdown";
import WaLine from "../components/WaLine";
import { LayoutProps } from "../utils/getLayoutProps";
import { getLinkPageProps } from "../utils/getPageProps";
import { revalidate } from "../utils/loadConfig";
import { renderFriendLinkApplyContent } from "../utils/pageCopy";
import { useLocale } from "../utils/localeContext";

export interface LinkPageProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  links: LinkItem[];
}

function application(props: LinkPageProps, url: string) {
  return renderFriendLinkApplyContent(props.layoutProps.friendLinkApplyContent, {
    siteName: props.layoutProps.siteName,
    description: props.layoutProps.description,
    url,
    logo: props.layoutProps.logo || props.authorCardProps.logo || `${url}/logo.svg`,
  });
}

type Page = LinkPageProps & { origin: string; html: ReaderHtml };

const LinkPage = (props: Page) => {
  const { t, locale } = useLocale();
  const [alternate, setAlternate] = useState<{ original: ReaderHtml; html: ReaderHtml }>();
  useEffect(() => {
    // A mirror may have a different origin from the configured public URL.
    const source = application(props, window.location.origin);
    if (source === application(props, props.origin)) return;
    let active = true;
    void import("../components/Markdown/compile").then(({ compileMarkdown }) => {
      if (active) setAlternate({ original: props.html, html: compileMarkdown(source, locale) });
    }).catch(() => { /* Keep the pre-rendered application if the chunk is offline. */ });
    return () => { active = false; };
  }, [props.layoutProps, props.authorCardProps, props.origin, props.html, locale]);
  return (
    <Layout
      option={props.layoutProps}
      title="友情链接"
      sideBar={<AuthorCard option={props.authorCardProps} />}
    >
      <div className="bg-white dark:text-dark card-shadow dark:bg-dark dark:card-shadow-dark py-5 px-5 md:py-7 md:px-8">
        <div>
          <div className="text-2xl md:text-3xl text-gray-700 dark:text-dark text-center">
            {t("links")}
          </div>
        </div>
        <div className="flex flex-col mt-6 mb-2">
          <p className="mb-6 ">{props.layoutProps.friendLinkIntro}</p>
          <div className="grid gap-2 sm:gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
            {props.links.map((link) => (
              <LinkCard link={link} key={`${link.url}${link.name}`} />
            ))}
          </div>
          <hr className="mt-8 dark:border-hr-dark" />
          <div className="mt-4 text-sm md:text-base ">
            <StaticMarkdown html={alternate?.original === props.html ? alternate.html : props.html} />
          </div>
        </div>
      </div>
      <WaLine enable={props.layoutProps.enableComment} visible={true} />
    </Layout>
  );
};

export default LinkPage;
export async function getStaticProps(): Promise<{
  props: Page;
  revalidate?: number;
}> {
  const props = await getLinkPageProps();
  let origin = "";
  try {
    origin = new URL(props.layoutProps.baseUrl).origin;
  } catch {
    // Installations without a canonical URL resolve it in the browser.
  }
  const html = compileMarkdown(application(props, origin), resolveLocale(props.layoutProps.siteLanguage));
  return {
    props: { ...props, origin, html },
    ...revalidate,
  };
}
