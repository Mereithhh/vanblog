import { parseNavStructure } from "../MarkdownTocBar/tools";
import { hasToc } from "../../utils/hasToc";

export * from "./constants";
import {
  TOC_DRAWER_FAB_ATTR, TOC_DRAWER_FAB_CLASS, TOC_DRAWER_OPEN_LABEL,
  TOC_DRAWER_TITLE, TOC_DRAWER_PANEL_ID, TOC_DRAWER_PANEL_ATTR, TOC_DRAWER_PANEL_CLASS,
} from "./constants";

export type TocDrawerAction =
  | "open"
  | "close"
  | "toggle"
  | "select"
  | "overlay"
  | "escape";

export function shouldShowMobileTocFab(content: string): boolean {
  return hasToc(content);
}

export function tocDrawerEntries(content: string) {
  return parseNavStructure(content).map((item) => ({
    text: item.text,
    level: item.level,
    index: item.index,
  }));
}

export function reduceTocDrawerOpen(
  open: boolean,
  action: TocDrawerAction
): boolean {
  switch (action) {
    case "open":
      return true;
    case "toggle":
      return !open;
    case "close":
    case "select":
    case "overlay":
    case "escape":
      return false;
    default:
      return open;
  }
}

export function describeTocDrawer(content: string, open: boolean) {
  const entries = tocDrawerEntries(content);
  const showFab = entries.length > 0;
  return {
    showFab,
    open: showFab && open,
    entries,
    fab: {
      tag: "button" as const,
      type: "button" as const,
      ariaLabel: TOC_DRAWER_OPEN_LABEL,
      attr: TOC_DRAWER_FAB_ATTR,
      className: TOC_DRAWER_FAB_CLASS,
    },
    panel: {
      id: TOC_DRAWER_PANEL_ID,
      role: "dialog" as const,
      ariaModal: true,
      ariaLabel: TOC_DRAWER_TITLE,
      attr: TOC_DRAWER_PANEL_ATTR,
      className: TOC_DRAWER_PANEL_CLASS,
    },
  };
}
