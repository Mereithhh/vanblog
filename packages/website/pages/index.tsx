import { useLocale } from "../utils/localeContext";
import AuthorCard, { AuthorCardProps } from "../components/AuthorCard";
import Layout from "../components/Layout";
import PageNav from "../components/PageNav";
import PostCard from "../components/PostCard";
import { HeadlessCmsLanding, ThemedHomeView } from "../components/ThemeLayouts";
import { Article } from "../types/article";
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
  articles: Article[];
}

function DemoNotice() {
  const { t } = useLocale();
  return (
    <aside className="mx-auto mb-4 max-w-5xl border-l-2 border-blue-500 px-4 py-2 text-sm leading-6 text-gray-700 dark:text-gray-200">
      {t("demoHint")}{" "}
      <a className="underline underline-offset-4" href="/admin/user/login">{t("tryAdmin")} →</a>
    </aside>
  );
}

const Home = (props: IndexPageProps) => {
  const shell = props.layoutProps.activeThemeLayout?.shell || "classic";
  const isCustomShell = shell !== "classic";
  const isHeadlessCms = Boolean(props.layoutProps.headlessCmsMode);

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
      {props.layoutProps.demo && !isHeadlessCms && props.currPage === 1 && <DemoNotice />}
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
                setContent={() => {}}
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
                content={article.content || ""}
                type={"overview"}
                enableComment={props.layoutProps.enableComment}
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
