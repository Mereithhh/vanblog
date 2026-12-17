import { daysAgo, parseInstantMs } from "./relativeTime";

/** Default from site settings when the stored value is missing or not a positive number. */
export const DEFAULT_EXPIRATION_DAYS = 30;

/**
 * A publish and its first save can land a few milliseconds apart.
 * Treat anything under a minute as the same event, so a new post does not
 * also show「更新于」.
 */
export const MEANINGFUL_UPDATE_MS = 60 * 1000;

export function expirationThreshold(expirationDays?: number): number {
  const days = Number(expirationDays);
  return Number.isFinite(days) && days > 0 ? days : DEFAULT_EXPIRATION_DAYS;
}

/** Last edit when that timestamp parses; otherwise the publish time. */
export function articleAlertInstant(updatedAt: unknown, createdAt: unknown): unknown {
  return Number.isFinite(parseInstantMs(updatedAt)) ? updatedAt : createdAt;
}

export function isArticleOutdated(
  updatedAt: unknown,
  createdAt: unknown,
  expirationDays?: number,
  now: number = Date.now(),
): boolean {
  return (
    daysAgo(articleAlertInstant(updatedAt, createdAt), now) >
    expirationThreshold(expirationDays)
  );
}

export function hasMeaningfulUpdate(createdAt: unknown, updatedAt: unknown): boolean {
  const created = parseInstantMs(createdAt);
  const updated = parseInstantMs(updatedAt);
  if (!Number.isFinite(created) || !Number.isFinite(updated)) {
    return false;
  }
  return updated - created >= MEANINGFUL_UPDATE_MS;
}

/**
 * Label for the public article meta. Same calendar day includes the clock,
 * so a same-day edit is visible next to the publish date.
 */
export function articleUpdatedDisplay(
  createdAt: unknown,
  updatedAt: unknown,
  formatDate: (value: Date) => string,
  formatDateTime: (value: Date) => string,
): string | null {
  if (!hasMeaningfulUpdate(createdAt, updatedAt)) {
    return null;
  }
  const created = new Date(parseInstantMs(createdAt));
  const updated = new Date(parseInstantMs(updatedAt));
  const createdLabel = formatDate(created);
  const updatedDate = formatDate(updated);
  if (!updatedDate) {
    return null;
  }
  if (createdLabel === updatedDate) {
    return formatDateTime(updated) || updatedDate;
  }
  return updatedDate;
}
