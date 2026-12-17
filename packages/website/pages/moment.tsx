import { getPublicMeta } from "../api/getAllData";
import { getLayoutProps, LayoutProps } from "../utils/getLayoutProps";
import { config } from "../utils/loadConfig";
import Layout from "../components/Layout";
import { useLocale } from "../utils/localeContext";
import { useSiteDate } from "../utils/siteDate";
export async function getServerSideProps() {
  const data = await getPublicMeta();
  const { data: items } = await (await fetch(config.baseUrl + "api/public/moments")).json();
  return { props: { layout: getLayoutProps(data), items: items || [] } };
}
export default function Moments({
  layout,
  items,
}: {
  layout: LayoutProps;
  items: Array<{ id: number; author: string; content: string; createdAt: string }>;
}) {
  const { locale } = useLocale(),
    date = useSiteDate();
  const title = locale === "en" ? "Notes" : locale === "zh-TW" ? "動態" : "动态";
  return (
    <Layout title={title} option={layout} sideBar={null}>
      <div className="rounded-xl bg-white dark:bg-dark p-6 break-words">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {!items.length && (
          <p className="my-4">
            {locale === "en" ? "No notes yet" : locale === "zh-TW" ? "尚無動態" : "暂无动态"}
          </p>
        )}
        {items.map((m) => (
          <article key={m.id} className="border-b border-gray-200 dark:border-gray-700 py-6">
            <p className="text-sm opacity-70">
              {m.author} · <time dateTime={m.createdAt}>{date(new Date(m.createdAt))}</time>
            </p>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed">{m.content}</p>
          </article>
        ))}
      </div>
    </Layout>
  );
}
