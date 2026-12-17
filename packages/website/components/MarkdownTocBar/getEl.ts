import type { NavItem } from "./tools";
import { normalizeHeadingText } from "../../utils/headingText";

export const getEl = (item: NavItem, all: NavItem[]): HTMLElement | undefined => {
  const tagName = `h${item.level}`;
  if (item.anchor) {
    const heading = document.getElementById(item.anchor);
    if (heading?.matches(tagName + "[data-id]")) return heading;
  }
  const target = normalizeHeadingText(item.text);
  const els = Array.from(
    document.querySelectorAll<HTMLElement>(`${tagName}[data-id]`)
  ).filter(
    (el) => normalizeHeadingText(el.getAttribute("data-id")) === target
  );
  if (els.length > 1) {
    // 相同的规则找 index
    const index = all
      .filter((j) => {
        return (
          j.level == item.level &&
          normalizeHeadingText(j.text) === target
        );
      })
      .findIndex((val) => {
        if (val.index == item.index) {
          return true;
        }
        return false;
      });
    return els[index];
  } else {
    return els[0];
  }
};
