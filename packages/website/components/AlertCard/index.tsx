import {
  articleAlertInstant,
  isArticleOutdated,
} from "../../utils/articleFreshness";
import { daysAgo } from "../../utils/relativeTime";
import { useLocale } from "../../utils/localeContext";

export default function AlertCard(props: {
  updatedAt: Date;
  createdAt: Date;
  showExpirationReminder?: boolean;
  expirationDays?: number;
}) {
  const { tf } = useLocale();
  if (!props.showExpirationReminder) {
    return null;
  }
  if (
    !isArticleOutdated(
      props.updatedAt,
      props.createdAt,
      props.expirationDays,
    )
  ) {
    return null;
  }

  const reference = articleAlertInstant(props.updatedAt, props.createdAt);
  return (
    <div
      className="warning-card text-gray-600 dark:text-dark"
      data-article-outdated=""
    >
      <div>
        {tf("expirationNotice", {
          createdDays: daysAgo(props.createdAt),
          updatedDays: daysAgo(reference),
        })}
      </div>
    </div>
  );
}
