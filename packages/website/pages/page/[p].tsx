import Head from "next/head";
import { getPublicMeta } from "../../api/getAllData";
import AuthorCard, { AuthorCardProps } from "../../components/AuthorCard";
import Layout from "../../components/Layout";
import PageNav from "../../components/PageNav";
import PostCard from "../../components/PostCard";
import { ThemedHomeView } from "../../components/ThemeLayouts";
import Waline from "../../components/WaLine";
import type { FeedArticle } from "../../utils/readerProps";
import { getArticlePath } from "../../utils/getArticlePath";
import { LayoutProps } from "../../utils/getLayoutProps";
import { getPagePagesProps } from "../../utils/getPageProps";
import { getArticlesKeyWord } from "../../utils/keywords";
import { revalidate } from "../../utils/loadConfig";
import { sanitizeArticlesPerPage } from "../../utils/articlesPerPage";
import { pageCount } from "../../components/PageNav/core";

export interface PagePagesProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  currPage: number;
  articles: FeedArticle[];
}

const PagePages = (props: PagePagesProps) => {
  const shell = props.layoutProps.activeThemeLayout?.shell || "classic";
  const isCustomShell = shell !== "classic";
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
        isCustomShell ? null : (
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
      {isCustomShell ? (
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
                copyrightAggreement={props.layoutProps.copyrightAggreement}
                openArticleLinksInNewWindow={
                  props.layoutProps.openArticleLinksInNewWindow == "true"
                }
                customCopyRight={null}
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
                private={article.private}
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

export default PagePages;

export async function getStaticPaths() {
  const data = await getPublicMeta();
  const pageSize = sanitizeArticlesPerPage(data.meta.siteInfo?.articlesPerPage);
  const total = pageCount(data.totalArticles, pageSize);
  const paths = [];
  for (let i = 1; i <= total; i++) {
    paths.push({
      params: {
        p: String(i),
      },
    });
  }
  return {
    paths,
    fallback: "blocking",
  };
}

export async function getStaticProps({
  params,
}: any) {
  const props = await getPagePagesProps(params.p);
  return props?.articles.length ? { props, ...revalidate } : { notFound: true, revalidate: 30 };
}
