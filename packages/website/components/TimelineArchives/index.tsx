import TimeLineItem from "../TimeLineItem";
import { TimelineYearGroup } from "../../utils/timelineMonths";
import { Article } from "../../types/article";
import { useLocale } from "../../utils/localeContext";
import { archivePostCount } from "../../utils/i18n";

const englishMonth = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" });

export default function TimelineArchives(props: {
  yearGroups: TimelineYearGroup<Article>[];
  openArticleLinksInNewWindow: boolean;
}) {
  const { locale } = useLocale();
  if (!props.yearGroups.length) {
    return null;
  }
  return (
    <div className="flex flex-col mt-2">
      {props.yearGroups.map((yearGroup) => {
        if (yearGroup.months.length === 0) {
          return (
            <section
              key={yearGroup.year}
              data-timeline-year={String(yearGroup.year)}
            >
              <TimeLineItem
                openArticleLinksInNewWindow={props.openArticleLinksInNewWindow}
                defaultOpen={true}
                date={yearGroup.label}
                articles={yearGroup.articles}
              ></TimeLineItem>
            </section>
          );
        }
        return (
          <section
            key={yearGroup.year}
            data-timeline-year={String(yearGroup.year)}
            className="mb-6 last:mb-0"
          >
            <div className="flex items-center mb-3">
              <h2 className="text-xl md:text-2xl font-bold dark:text-dark">
                {yearGroup.label}
              </h2>
              <div className="ml-2 text-sm md:text-base text-gray-600 font-normal dark:text-slate-300">
                {archivePostCount(locale, yearGroup.articles.length)}
              </div>
            </div>
            <div className="pl-3 md:pl-4 border-l border-gray-200 dark:border-dark-2">
              {yearGroup.months.map((monthGroup) => (
                <div
                  key={monthGroup.key}
                  data-timeline-month={monthGroup.key}
                >
                  <TimeLineItem
                    openArticleLinksInNewWindow={
                      props.openArticleLinksInNewWindow
                    }
                    defaultOpen={true}
                    compact={true}
                    periodKey={monthGroup.key}
                    date={locale === "en"
                      ? englishMonth.format(Date.UTC(yearGroup.year, monthGroup.month - 1, 1))
                      : monthGroup.label}
                    articles={monthGroup.articles}
                  ></TimeLineItem>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
