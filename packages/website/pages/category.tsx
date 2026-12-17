import CategoryBranches from '../components/CategoryBranches';
import AuthorCard, { AuthorCardProps } from "../components/AuthorCard";
import CategoryList from "../components/CategoryList";
import Layout from "../components/Layout";
import { Article } from "../types/article";
import { isDefaultExpandAllCategories } from "../utils/categoryExpand";
import { LayoutProps } from "../utils/getLayoutProps";
import { getCategoryPageProps } from "../utils/getPageProps";
import { revalidate } from "../utils/loadConfig";
import { useLocale } from "../utils/localeContext";

export interface CategoryPageProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  sortedArticles: Record<string, Article[]>;
  wordTotal: number;
}
const CategoryHeader = (props: {
  catelogNum: number;
  postNum: number;
  tagNum: number;
  wordTotal: number;
}) => {
  const { t, tf } = useLocale();
  return (
    <div>
      <div className="text-2xl md:text-3xl text-gray-700 text-center dark:text-dark">
        {t("categories")}
      </div>
      <div className="text-center text-gray-600 text-sm mt-2 mb-4 font-light dark:text-dark">
        {tf("statsSummary", {
          categories: props.catelogNum,
          posts: props.postNum,
          tags: props.tagNum,
          words: props.wordTotal,
        })}
      </div>
    </div>
  );
};

const CategoryPage = (props: CategoryPageProps) => {
  return (
    <Layout
      option={props.layoutProps}
      title="分类"
      sideBar={<AuthorCard option={props.authorCardProps} />}
    >
      <div className="bg-white card-shadow dark:bg-dark dark:card-shadow-dark py-4 px-8 md:py-6 md:px-8">
        <CategoryBranches/>
        <CategoryHeader
          catelogNum={props.authorCardProps.catelogNum}
          postNum={props.authorCardProps.postNum}
          tagNum={props.authorCardProps.tagNum}
          wordTotal={props.wordTotal}
        />
        <CategoryList
          sortedArticles={props.sortedArticles}
          defaultExpandAll={isDefaultExpandAllCategories(
            props.layoutProps.defaultExpandAllCategories
          )}
          openArticleLinksInNewWindow={
            props.layoutProps.openArticleLinksInNewWindow == "true"
          }
        />
      </div>
    </Layout>
  );
};

export default CategoryPage;
export async function getStaticProps(): Promise<{
  props: CategoryPageProps;
  revalidate?: number;
}> {
  return {
    props: await getCategoryPageProps(),
    ...revalidate,
  };
}
