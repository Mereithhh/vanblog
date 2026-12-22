import { decodeHeadingHash, headingHashHref } from "./headingHash";

/** Article links never inherit query parameters or a reader's scroll position. */
export function articleUrl({ origin, pathname }: Pick<Location, "origin" | "pathname">) {
  return origin + pathname;
}

export function activeSection() {
  const id = decodeHeadingHash(location.hash);
  const heading = id && document.getElementById(id);
  if (!heading || !heading.matches(".post-content .markdown-heading")) return null;
  return { id, url: articleUrl(location) + headingHashHref(id) };
}

export const SECTION_CHANGE = "vanblog:sectionchange";

export function replaceSection(hash: string) {
  window.history.replaceState(window.history.state, "", hash || location.pathname + location.search);
  // replaceState does not emit a native hashchange.
  window.dispatchEvent(new Event(SECTION_CHANGE));
}
