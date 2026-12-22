import { getPublicMeta } from "../../api/getAllData";
import CategoryBranches from '../../components/CategoryBranches';
import AuthorCard, { AuthorCardProps } from "../../components/AuthorCard";
import Layout from "../../components/Layout";
import TimeLineItem from "../../components/TimeLineItem";
import { Article } from "../../types/article";
import { LayoutProps } from "../../utils/getLayoutProps";
import { getCategoryPagesProps } from "../../utils/getPageProps";
import { revalidate } from "../../utils/loadConfig";
import { useLocale } from "../../utils/localeContext";
import { archiveSummary } from "../../utils/i18n";
export interface CategoryPagesProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  curCategory: string;
  sortedArticles: Record<string, Article[]>;
  curNum: number;
  wordTotal: number;
}
const CategoryPages = (props: CategoryPagesProps) => {
  const { locale } = useLocale();
  return (
    <Layout
      option={props.layoutProps}
      title={props.curCategory}
      sideBar={<AuthorCard option={props.authorCardProps}></AuthorCard>}
    >
      <div className="bg-white card-shadow dark:bg-dark dark:card-shadow-dark py-4 px-5 md:py-6 md:px-8">
        <div>
          <h1 className="text-2xl md:text-3xl text-gray-700 text-center dark:text-dark [overflow-wrap:anywhere]">
            {props.curCategory}
          </h1>
          <div className="text-center text-gray-600 text-sm mt-2 mb-4 text-balance dark:text-slate-300">
            {archiveSummary(locale, { posts: props.curNum, words: props.wordTotal })}
          </div>
        </div>
        <CategoryBranches current={props.curCategory}/>
        <div className="flex flex-col mt-2">
          {Object.keys(props.sortedArticles)
            .sort((a, b) => parseInt(b) - parseInt(a))
            .map((eachDate: string) => {
              return (
                <TimeLineItem
                  openArticleLinksInNewWindow={
                    props.layoutProps.openArticleLinksInNewWindow == "true"
                  }
                  defaultOpen={true}
                  key={eachDate}
                  date={eachDate}
                  articles={props.sortedArticles[eachDate]}
                ></TimeLineItem>
              );
            })}
        </div>
      </div>
    </Layout>
  );
};

export default CategoryPages;
export async function getStaticPaths() {
  const data = await getPublicMeta();

  const paths = data.meta.categories.map((category) => ({
    params: {
      category: category,
    },
  }));

  return {
    paths,
    fallback: "blocking",
  };
}
export async function getStaticProps({
  params,
}: any): Promise<
  | { props: CategoryPagesProps; revalidate?: number }
  | { notFound: true; revalidate?: number }
> {
  const result = await getCategoryPagesProps(params.category);
  if ("notFound" in result) {
    return {
      notFound: true,
      ...revalidate,
    };
  }
  return {
    props: result,
    ...revalidate,
  };
}
