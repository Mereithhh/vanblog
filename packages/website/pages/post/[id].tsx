import { ReadingLinks, useReadingIndex } from "../../components/ReadingLinks";
import Head from "next/head";
import { useEffect, useState } from "react";
import { getArticlesByOption } from "../../api/getArticles";
import { ArticleWidgets, hasWidgets, Sponsored } from "../../components/ArticleWidgets";
import Layout from "../../components/Layout";
import PostCard from "../../components/PostCard";
import Toc from "../../components/Toc";
import { Article } from "../../types/article";
import { articleShareImageMeta } from "../../utils/articleCover";
import { getArticlePath } from "../../utils/getArticlePath";
import { LayoutProps } from "../../utils/getLayoutProps";
import { getPostPagesProps } from "../../utils/getPageProps";
import { hasToc } from "../../utils/hasToc";
import { getArticlesKeyWord } from "../../utils/keywords";
import { buildArticleJsonLd } from "../../utils/seoJsonLd";
import { revalidate } from "../../utils/loadConfig";
import Custom404 from "../404";

export interface PostPagesProps {
  layoutProps: LayoutProps;
  article: Article;
  pay: string[];
  payDark: string[];
  author: string;
  pre: {
    id: number;
    title: string;
    pathname?: string;
  };
  next: {
    id: number;
    title: string;
    pathname?: string;
  };
  showSubMenu: "true" | "false";
  siteUrl: string;
}
const PostPages = (props: PostPagesProps) => {
  const [content, setContent] = useState(props?.article?.content || "");
  useEffect(() => {
    // nextjs 切换页面时，不会重新设置 content ，需要手动更新
    setContent(props?.article?.content || "")
  }, [props.article])
  const posts = useReadingIndex(props.article?.private ? undefined : props.article?.id);
  if (!props.article) {
    return <Custom404 name="文章" />;
  }
  const options = props.layoutProps.articleWidgets || {};
  const widgets = {
    ...options,
    recentPosts: options.recentPosts === true,
    recentComments:
      options.recentComments === true &&
      props.layoutProps.enableComment === "true" &&
      !props.article.disableComments,
  };
  const showWidgets = !props.article.private && hasWidgets(widgets);
  const articleSlug = String(getArticlePath(props.article));
  const origin = String(props.siteUrl || "").replace(/\/+$/, "");
  const canonicalUrl = origin
    ? `${origin}/post/${encodeURIComponent(articleSlug)}`
    : `/post/${encodeURIComponent(articleSlug)}`;
  const markdownUrl = origin
    ? `${origin}/post/${encodeURIComponent(articleSlug)}.md`
    : `/post/${encodeURIComponent(articleSlug)}.md`;
  const articleJsonLd = !props.article.private
    ? buildArticleJsonLd({
        title: props.article.title,
        slug: articleSlug,
        content: props.article.content || "",
        category: props.article.category,
        tags: props.article.tags,
        cover: props.article.cover,
        author: props.author,
        createdAt: props.article.createdAt,
        updatedAt: props.article.updatedAt,
        siteName: props.layoutProps.siteName,
        siteUrl: props.siteUrl,
        siteLanguage: props.layoutProps.siteLanguage,
      })
    : null;
  const description = articleJsonLd?.["@graph"][0]?.description;
  return (
    <Layout
      option={props.layoutProps}
      title={props.article.title}
      description={description}
      sideBar={
        showWidgets || hasToc(content) ? (
          <>
            {showWidgets && (
              <ArticleWidgets options={widgets} posts={posts} id={props.article.id} />
            )}
            {hasToc(content) && <Toc content={content} showSubMenu={props.showSubMenu} />}
          </>
        ) : null
      }
    >
      <Head>
        <link rel="canonical" href={canonicalUrl} />
        {!props.article.private && (
          <link
            rel="alternate"
            type="text/markdown"
            title={`${props.article.title} (Markdown)`}
            href={markdownUrl}
          />
        )}
        <meta property="og:type" content="article" />
        {description && <meta property="og:description" content={description} />}
        <meta property="og:title" content={props.article.title} />
        <meta property="og:url" content={canonicalUrl} />
        <meta
          name="keywords"
          content={getArticlesKeyWord([props.article]).join(",")}
        ></meta>
        {articleShareImageMeta(props.article.cover, props.siteUrl).map(
          (tag, index) =>
            "property" in tag ? (
              <meta key={`og-${index}`} property={tag.property} content={tag.content} />
            ) : (
              <meta key={`tw-${index}`} name={tag.name} content={tag.content} />
            )
        )}
        {articleJsonLd ? (
          <script
            type="application/ld+json"
            id="vanblog-ssr-article-jsonld"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c") }}
          />
        ) : null}
      </Head>
      <PostCard
        showEditButton={props.layoutProps.showEditButton === "true"}
        showExpirationReminder={
          props.layoutProps.showExpirationReminder == "true"
        }
        expirationDays={props.layoutProps.expirationDays}
        copyrightAggreement={props.layoutProps.copyrightAggreement}
        openArticleLinksInNewWindow={
          props.layoutProps.openArticleLinksInNewWindow == "true"
        }
        customCopyRight={props.article.copyright || null}
        top={props.article.top || 0}
        id={getArticlePath(props.article)}
        articleId={props.article.id}
        key={props.article.id}
        title={props.article.title}
        updatedAt={new Date(props.article.updatedAt)}
        createdAt={new Date(props.article.createdAt)}
        catelog={props.article.category}
        content={content}
        setContent={setContent}
        type={"article"}
        pay={props.pay}
        payDark={props.payDark}
        private={props.article.private}
        author={props.author} authorUrl={props.article.authorUrl}
        tags={props.article.tags}
        cover={props.article.cover}
        pre={props.pre}
        next={props.next}
        enableComment={props.article.disableComments ? "false" : props.layoutProps.enableComment}
        hideDonate={props.layoutProps.showDonateButton == "false"}
        hideCopyRight={props.layoutProps.showCopyRight == "false"}
      ></PostCard>
      {!props.article.private && widgets.adPosition === "footer" && <Sponsored options={widgets} />}
      {!props.article.private && <ReadingLinks posts={posts} id={props.article.id} />}
    </Layout>
  );
};

export default PostPages;

export async function getStaticPaths() {
  const data = await getArticlesByOption({
    page: 1,
    pageSize: -1,
    toListView: true,
  });
  const paths = data.articles.map((article) => ({
    params: {
      id: String(getArticlePath(article)),
    },
  }));
  return {
    paths,
    fallback: "blocking",
  };
}

export async function getStaticProps({
  params,
}: any): Promise<{ props: PostPagesProps; revalidate?: number }> {
  return {
    props: await getPostPagesProps(params.id),
    ...revalidate,
  };
}
