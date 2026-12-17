import { ReadingLinks, useReadingIndex } from "../../components/ReadingLinks";
import Head from "next/head";
import { useState } from "react";
import { getArticlesByOption } from "../../api/getArticles";
import { ArticleWidgets, hasWidgets, Sponsored } from "../../components/ArticleWidgets";
import Layout from "../../components/Layout";
import PostCard from "../../components/PostCard";
import Toc from "../../components/Toc";
import { articleShareImageMeta } from "../../utils/articleCover";
import { getArticlePath } from "../../utils/getArticlePath";
import { LayoutProps } from "../../utils/getLayoutProps";
import { getPostPagesProps } from "../../utils/getPageProps";
import { useLocale } from "../../utils/localeContext";
import { getArticlesKeyWord } from "../../utils/keywords";
import type { preparePost } from "../../utils/readerProps";
import { revalidate } from "../../utils/loadConfig";
import Custom404 from "../404";

export type PostPagesProps = ReturnType<typeof preparePost> & {
  layoutProps: LayoutProps;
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
  if (!props.article) return <Custom404 name="文章" />;
  // Remount on navigation so an outstanding unlock cannot paint a different post.
  return <Reader key={props.article.id} {...props} />;
};

function Reader(props: PostPagesProps) {
  const { locale } = useLocale();
  const [unlocked, setUnlocked] = useState<PostPagesProps["reading"]>(null);
  const reading = props.reading ?? unlocked;
  const onUnlock = async (source: string) => {
    const { compileReading } = await import("../../components/Markdown/compile");
    setUnlocked(compileReading(source, locale));
  };
  const posts = useReadingIndex(props.article.private ? undefined : props.article.id);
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
  const { articleJsonLd } = props;
  const description = articleJsonLd?.["@graph"][0]?.description;
  return (
    <Layout
      option={props.layoutProps}
      title={props.article.title}
      description={description}
      sideBar={
        showWidgets || !!reading?.toc.length ? (
          <>
            {showWidgets && (
              <ArticleWidgets options={widgets} posts={posts} id={props.article.id} />
            )}
            {!!reading?.toc.length && <Toc items={reading.toc} showSubMenu={props.showSubMenu} />}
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
        html={reading?.html}
        toc={reading?.toc}
        onUnlock={onUnlock}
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
}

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
