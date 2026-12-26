import { describe, expect, it } from "vitest";
import dayjs from "dayjs";
import { tf, SiteLocale } from "../utils/i18n";
import { calcRunningTimeParts, formatRunningTime } from "../utils/runningTime";

const makeTf = (locale: SiteLocale) => (key: string, vars: Record<string, string | number>) =>
  tf(key, vars, locale);

describe("RunningTime formatting", () => {
  const since = "2023-03-27T03:04:00.000Z";

  it("keeps day-only format when elapsed time is under 365 days", () => {
    const now = dayjs(since)
      .add(364, "days")
      .add(23, "hours")
      .add(59, "minutes")
      .add(59, "seconds");

    expect(calcRunningTimeParts(since, now)).toEqual({
      years: 0,
      days: 364,
      hours: 23,
      mins: 59,
      secs: 59,
    });
    expect(formatRunningTime(since, now, makeTf("zh-CN"))).toBe("364天23小时59分59秒");
    expect(formatRunningTime(since, now, makeTf("zh-TW"))).toBe("364天23小時59分59秒");
    expect(formatRunningTime(since, now, makeTf("en"))).toBe("364d 23h 59m 59s");
  });

  it("switches to years + remaining days starting at 365 days", () => {
    const atOneYear = dayjs(since).add(365, "days");
    expect(calcRunningTimeParts(since, atOneYear)).toEqual({
      years: 1,
      days: 0,
      hours: 0,
      mins: 0,
      secs: 0,
    });
    expect(formatRunningTime(since, atOneYear, makeTf("zh-CN"))).toBe("1年0天0小时0分0秒");
    expect(formatRunningTime(since, atOneYear, makeTf("en"))).toBe("1y 0d 0h 0m 0s");
  });

  it("formats multi-year durations cleanly across all locales", () => {
    const now = dayjs(since)
      .add(1370, "days")
      .add(10, "hours")
      .add(31, "minutes")
      .add(50, "seconds");

    expect(calcRunningTimeParts(since, now)).toEqual({
      years: 3,
      days: 275,
      hours: 10,
      mins: 31,
      secs: 50,
    });
    expect(formatRunningTime(since, now, makeTf("zh-CN"))).toBe("3年275天10小时31分50秒");
    expect(formatRunningTime(since, now, makeTf("zh-TW"))).toBe("3年275天10小時31分50秒");
    expect(formatRunningTime(since, now, makeTf("en"))).toBe("3y 275d 10h 31m 50s");
  });

  it("clamps future or invalid dates to zero", () => {
    const beforeSince = dayjs(since).subtract(5, "hours");
    expect(calcRunningTimeParts(since, beforeSince)).toEqual({
      years: 0,
      days: 0,
      hours: 0,
      mins: 0,
      secs: 0,
    });
    expect(calcRunningTimeParts("not-a-date", since)).toEqual({
      years: 0,
      days: 0,
      hours: 0,
      mins: 0,
      secs: 0,
    });
  });
});
