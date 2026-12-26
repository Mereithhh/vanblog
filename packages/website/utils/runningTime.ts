import dayjs, { ConfigType } from "dayjs";

export interface RunningTimeParts {
  years: number;
  days: number;
  hours: number;
  mins: number;
  secs: number;
}

const DAYS_PER_YEAR = 365;
const SECONDS_PER_DAY = 24 * 60 * 60;
const SECONDS_PER_HOUR = 60 * 60;
const SECONDS_PER_MINUTE = 60;

export function calcRunningTimeParts(
  since: ConfigType,
  now: ConfigType = dayjs()
): RunningTimeParts {
  const start = dayjs(since);
  const current = dayjs(now);
  if (!start.isValid() || !current.isValid()) {
    return { years: 0, days: 0, hours: 0, mins: 0, secs: 0 };
  }

  const totalSeconds = Math.max(0, current.diff(start, "seconds"));
  const totalDays = Math.floor(totalSeconds / SECONDS_PER_DAY);
  const years = totalDays >= DAYS_PER_YEAR ? Math.floor(totalDays / DAYS_PER_YEAR) : 0;
  const days = years > 0 ? totalDays % DAYS_PER_YEAR : totalDays;
  const remAfterDays = totalSeconds % SECONDS_PER_DAY;
  const hours = Math.floor(remAfterDays / SECONDS_PER_HOUR);
  const mins = Math.floor((remAfterDays % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const secs = remAfterDays % SECONDS_PER_MINUTE;

  return { years, days, hours, mins, secs };
}

export function formatRunningTime(
  since: ConfigType,
  now: ConfigType,
  tf: (key: string, vars: Record<string, string | number>) => string
): string {
  const { years, days, hours, mins, secs } = calcRunningTimeParts(since, now);
  if (years > 0) {
    return tf("runningFormatWithYears", { years, days, hours, mins, secs });
  }
  return tf("runningFormat", { days, hours, mins, secs });
}
