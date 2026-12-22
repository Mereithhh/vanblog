import { siteDateFormatter } from "../utils/siteDate";
import { compileMarkdown, type ReaderHtml } from "../components/Markdown/compile";
import { resolveLocale } from "../utils/i18n";
import { DonateItem } from "../api/getAllData";
import AuthorCard, { AuthorCardProps } from "../components/AuthorCard";
import Layout from "../components/Layout";
import PostCard from "../components/PostCard";
import { LayoutProps } from "../utils/getLayoutProps";
import { getAboutPageProps } from "../utils/getPageProps";
import { revalidate } from "../utils/loadConfig";
export interface About {
  updatedAt: string;
  content: string;
}
export interface AboutPageProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  donates: DonateItem[];
  about: About;
  pay: string[];
  payDark: string[];
  showDonateInfo: "true" | "false";
  showDonateInAbout: "true" | "false";
}
const getDonateTableMarkdown = (donates: DonateItem[], timeZone = "UTC") => {
  const format = siteDateFormatter(timeZone, true);
  let content = `
## 捐赠信息

| 捐赠人 | 捐赠金额|捐赠时间|
|---|---|---|
  `;
  for (const each of donates) {
    content =
      content +
      `|${each.name}|${each.value} 元|${format(each.updatedAt)}|\n`;
  }
  return content;
};
type RenderedAbout = Omit<AboutPageProps, "donates" | "about"> & {
  about: { updatedAt: string; html: ReaderHtml; titleAnchor: string | null };
};

const AboutPage = (props: RenderedAbout) => {
  return (
    <Layout
      title={props.layoutProps.aboutTitle}
      option={props.layoutProps}
      sideBar={<AuthorCard option={props.authorCardProps} />}
    >
      <PostCard
        showExpirationReminder={
          props.layoutProps.showExpirationReminder == "true"
        }
        openArticleLinksInNewWindow={false}
        id={0}
        key={"about"}
        private={false}
        title={props.layoutProps.aboutTitle}
        titleAnchor={props.about.titleAnchor}
        updatedAt={new Date(props.about.updatedAt)}
        createdAt={new Date(props.about.updatedAt)}
        pay={props.pay}
        payDark={props.payDark}
        catelog={"about"}
        html={props.about.html}
        type={"about"}
        showViewCount={props.layoutProps.showViewCount}
        enableComment={props.layoutProps.enableComment}
        top={0}
        customCopyRight={null}
        showDonateInAbout={props.showDonateInAbout == "true"}
        copyrightAggreement={props.layoutProps.copyrightAggreement}
        showEditButton={props.layoutProps.showEditButton === "true"}
      ></PostCard>
    </Layout>
  );
};

export default AboutPage;
export async function getStaticProps(): Promise<{
  props: RenderedAbout;
  revalidate?: number;
}> {
  const props = await getAboutPageProps();
  const { donates, about, ...rest } = props;
  const table = donates.length && props.showDonateInfo !== "false"
    ? getDonateTableMarkdown(donates, props.layoutProps.timeZone)
    : "";
  const pageHeading = { title: props.layoutProps.aboutTitle, anchor: null };
  const html = compileMarkdown(
    props.about.content + table, resolveLocale(props.layoutProps.siteLanguage),
    undefined, { pageHeading },
  );
  return {
    props: { ...rest, about: { updatedAt: about.updatedAt, html, titleAnchor: pageHeading.anchor } },
    ...revalidate,
  };
}
