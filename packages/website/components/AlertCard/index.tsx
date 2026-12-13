import { daysAgo } from "../../utils/relativeTime";
import { useLocale } from "../../utils/localeContext";

export default function (props: {
  updatedAt: Date;
  createdAt: Date;
  showExpirationReminder?: boolean;
  expirationDays?: number;
}) {
  const { tf } = useLocale();
  if (props.showExpirationReminder) {
    const diff = daysAgo(props.createdAt);

    if (diff > (props.expirationDays || 30)) {
      return (
        <div className="warning-card text-gray-600 dark:text-dark">
          <div>
            {tf("expirationNotice", {
              createdDays: diff,
              updatedDays: daysAgo(props.updatedAt),
            })}
          </div>
        </div>
      );
    }
  }

  return null;
}
