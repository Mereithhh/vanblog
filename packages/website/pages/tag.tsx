import Link from "next/link";
import AuthorCard, { AuthorCardProps } from "../components/AuthorCard";
import Layout from "../components/Layout";
import { encodeQuerystring } from "../utils/encode";
import { LayoutProps } from "../utils/getLayoutProps";
import { getTagPageProps } from "../utils/getPageProps";
import { revalidate } from "../utils/loadConfig";
import { getTarget } from "../components/Link/tools";
import { useLocale } from "../utils/localeContext";

export interface TagPageProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  tags: string[];
}
const TagPage = (props: TagPageProps) => {
  const { t } = useLocale();
  return (
    <Layout
      option={props.layoutProps}
      title={t("tags")}
      sideBar={<AuthorCard option={props.authorCardProps}></AuthorCard>}
    >
      <div className="bg-white card-shadow dark:bg-dark dark:card-shadow-dark py-4 px-5 md:py-6 md:px-8">
        <h1 className="text-2xl md:text-3xl text-gray-700 text-center dark:text-dark">{t("tags")}</h1>
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-4">
          {props.tags.map((tag) => (
            <Link
              href={`/tag/${encodeQuerystring(tag)}`}
              key={tag}
              className="min-w-0 py-2 text-gray-600 dark:text-slate-300 hover:underline underline-offset-4 [overflow-wrap:anywhere]"
              target={getTarget(
                props.layoutProps.openArticleLinksInNewWindow == "true"
              )}
            >
              {tag}
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default TagPage;
export async function getStaticProps(): Promise<{
  props: TagPageProps;
  revalidate?: number;
}> {
  return {
    props: await getTagPageProps(),
    ...revalidate,
  };
}
