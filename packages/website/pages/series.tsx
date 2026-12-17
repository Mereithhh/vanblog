import { getPublicMeta } from "../api/getAllData";
import { getLayoutProps, LayoutProps } from "../utils/getLayoutProps";
import { config } from "../utils/loadConfig";
import Layout from "../components/Layout";
import { chapters, ChapterList, ReadingPost } from "../components/ReadingLinks";
import { useLocale } from "../utils/localeContext";

export async function getServerSideProps() {
  const data = await getPublicMeta();
  const { data: posts } = await (await fetch(config.baseUrl + "api/public/reading")).json();
  return {
    props: {
      layout: getLayoutProps(data),
      posts: (posts || []).filter((p: ReadingPost) => p.series),
    },
  };
}
export default function Series({ layout, posts }: { layout: LayoutProps; posts: ReadingPost[] }) {
  const { locale } = useLocale();
  const title = locale === "en" ? "Series" : locale === "zh-TW" ? "專欄" : "专栏";
  return (
    <Layout title={title} option={layout} sideBar={null}>
      <div className="rounded-xl bg-white dark:bg-dark p-6 break-words">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {!posts.length && (
          <p className="my-4">
            {locale === "en" ? "No series yet" : locale === "zh-TW" ? "尚無專欄" : "暂无专栏"}
          </p>
        )}
        {Array.from(new Set(posts.map((p) => p.series))).map((name) => (
          <section key={name} className="mt-5">
            <h2 className="font-semibold">{name}</h2>
            <ChapterList items={chapters(posts, name!)} />
          </section>
        ))}
      </div>
    </Layout>
  );
}
