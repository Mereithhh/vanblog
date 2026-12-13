import { createContext, useContext, useMemo } from "react";

// Pages are pre-rendered. Keep calendar dates in the publishing site's time zone
// even if the reader is on the other side of midnight or a DST transition.
export const SiteTimeZone = createContext("UTC");

export function siteDateFormatter(timeZone: string) {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("sv-SE", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    formatter = new Intl.DateTimeFormat("sv-SE", { timeZone: "UTC" });
  }
  return (raw: string | Date) => {
    if (!raw) return "";
    const date = new Date(raw);
    return Number.isFinite(date.getTime()) ? formatter.format(date) : "";
  };
}

export function useSiteDate() {
  const zone = useContext(SiteTimeZone);
  return useMemo(() => siteDateFormatter(zone), [zone]);
}
