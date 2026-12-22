import { isOfficialDemo } from "../utils/officialDemo";
import { DemoNotice, DemoRelease } from "../components/DemoNotice";
import { resolveHeader } from "../components/NavBar/EditionHeader";
import AuthorCard, { AuthorCardProps } from "../components/AuthorCard";
import Layout from "../components/Layout";
import PageNav from "../components/PageNav";
import PostCard from "../components/PostCard";
import { HeadlessCmsLanding, ThemedHomeView } from "../components/ThemeLayouts";
import type { FeedArticle } from "../utils/readerProps";
import { LayoutProps } from "../utils/getLayoutProps";
import { getIndexPageProps } from "../utils/getPageProps";
import { revalidate } from "../utils/loadConfig";
import Waline from "../components/WaLine";
import Head from "next/head";
import { getArticlesKeyWord } from "../utils/keywords";
import { getArticlePath } from "../utils/getArticlePath";

export interface IndexPageProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  currPage: number;
  articles: FeedArticle[];
}

const Home = (props: IndexPageProps) => {
  const shell = props.layoutProps.activeThemeLayout?.shell || "classic";
  const isCustomShell = shell !== "classic";
  const isHeadlessCms = Boolean(props.layoutProps.headlessCmsMode);

  const showNotice = props.layoutProps.demo && !isHeadlessCms && props.currPage === 1;
  const official = isOfficialDemo(props.layoutProps.baseUrl);

  const pageNav = (
    <PageNav
      total={props.authorCardProps.postNum}
      current={props.currPage}
      base={"/"}
      more={"/page"}
      pageSize={props.layoutProps.articlesPerPage}
    />
  );

  return (
    <Layout
      journalHome={!props.layoutProps.headlessCmsMode}
      announcement={showNotice && official && (
        <DemoRelease sidebar={resolveHeader(props.layoutProps.activeThemeLayout) === "sidebar"} />
      )}
      option={props.layoutProps}
      title={props.layoutProps.siteName}
      sideBar={
        isHeadlessCms || isCustomShell ? null : (
          <AuthorCard option={props.authorCardProps}></AuthorCard>
        )
      }
    >
      <Head>
        <meta
          name="keywords"
          content={getArticlesKeyWord(props.articles).join(",")}
        ></meta>
      </Head>
      {showNotice && !official && <DemoNotice />}
      {isHeadlessCms ? (
        <HeadlessCmsLanding option={props.layoutProps} />
      ) : isCustomShell ? (
        <ThemedHomeView
          layoutProps={props.layoutProps}
          authorCardProps={props.authorCardProps}
          articles={props.articles}
          currPage={props.currPage}
          pageNav={pageNav}
        />
      ) : (
        <>
          <div className="space-y-2 md:space-y-4">
            {props.articles.map((article) => (
              <PostCard
                showEditButton={props.layoutProps.showEditButton === "true"}
                showExpirationReminder={
                  props.layoutProps.showExpirationReminder == "true"
                }
                openArticleLinksInNewWindow={
                  props.layoutProps.openArticleLinksInNewWindow == "true"
                }
                customCopyRight={null}
                private={article.private}
                top={article.top || 0}
                id={getArticlePath(article)}
                key={article.id}
                title={article.title}
                updatedAt={new Date(article.updatedAt)}
                createdAt={new Date(article.createdAt)}
                catelog={article.category}
                html={article.preview.html}
                type={"overview"}
                showViewCount={props.layoutProps.showViewCount}
                enableComment={article.disableComments ? "false" : props.layoutProps.enableComment}
                copyrightAggreement={props.layoutProps.copyrightAggreement}
              ></PostCard>
            ))}
          </div>
          {pageNav}
        </>
      )}
      <Waline enable={props.layoutProps.enableComment} visible={false} />
    </Layout>
  );
};

export default Home;
export async function getStaticProps(): Promise<{
  props: IndexPageProps;
  revalidate?: number;
}> {
  return {
    props: await getIndexPageProps(),
    ...revalidate,
  };
}
