import { useEffect, useMemo, useState } from "react";
import throttle from "lodash/throttle";
import { NavItem } from "./tools";
import { scrollTo } from "../../utils/scroll";
import { replaceSection } from "../../utils/articleUrl";
import { scrollElUntilSettled, scrollToNavHeading } from "./scrollToHeading";
import {
  decodeHeadingHash,
  findNavItemByHash,
  headingHashHref,
  headingHashMatches,
} from "../../utils/headingHash";
import { useLocale } from "../../utils/localeContext";

function findHeadingElByHash(rawHash: string): HTMLElement | null {
  const decoded = decodeHeadingHash(rawHash);
  if (!decoded || typeof document === "undefined") return null;
  const byId = document.getElementById(decoded);
  if (byId) return byId;
  const all = Array.from(
    document.querySelectorAll<HTMLElement>("[data-id], .markdown-heading")
  );
  return (
    all.find(
      (el) =>
        headingHashMatches(el.getAttribute("data-id"), rawHash) ||
        headingHashMatches(el.id, rawHash)
    ) || null
  );
}

export default function (props: {
  items: NavItem[];
  headingOffset: number;
  mobile?: boolean;
  onClose?: () => void;
  onNavigate?: (item: NavItem) => void;
}) {
  const { items } = props;
  const { t, locale } = useLocale();
  const [folded, setFolded] = useState<Set<number>>(() => new Set());
  // Use the closest lower-level heading even if a document skips a level.
  const parents = useMemo(() => {
    const stack: NavItem[] = [];
    return items.map((item) => {
      while (stack.length && stack[stack.length - 1].level >= item.level) stack.pop();
      const result = stack.map((p) => p.index);
      stack.push(item);
      return result;
    });
  }, [items]);
  const [currIndex, setCurrIndex] = useState(-1);

  useEffect(() => {
    const ancestors = parents[currIndex];
    if (ancestors?.length)
      setFolded((prev) =>
        ancestors.some((i) => prev.has(i))
          ? new Set(Array.from(prev).filter((i) => !ancestors.includes(i)))
          : prev,
      );
  }, [currIndex, parents]);

  const updateHash = (hash: string) => {
    if (!hash || typeof window === "undefined") return;
    const next = headingHashHref(hash);
    if (decodeHeadingHash(window.location.hash) === decodeHeadingHash(next)) {
      return;
    }
    replaceSection(next);
  };
  // The sticky rail stays mounted on small screens. Let it track the document
  // once, even while its mobile counterpart is open.
  useEffect(() => {
    // Build one ordered heading list per rendered article. Querying all
    // matching elements again for each item on every scroll is quadratic.
    const selector = ".post-content :is(h1,h2,h3,h4,h5,h6)[data-id]";
    let headings = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const handleScroll = throttle(() => {
      if (!headings.length || !headings[0].isConnected) {
        headings = Array.from(document.querySelectorAll<HTMLElement>(selector));
      }
      let active = items[0];
      for (const item of items) {
        const heading = headings[item.index];
        if (!heading) continue;
        if (heading.getBoundingClientRect().top > props.headingOffset + 8) break;
        active = item;
      }
      // Short final sections cannot always scroll up to the normal activation line.
      const root = document.scrollingElement;
      if (root && root.scrollTop > 0 && root.scrollHeight - root.clientHeight - root.scrollTop <= 1) {
        const target = findNavItemByHash(items, window.location.hash);
        const top = target && headings[target.index]?.getBoundingClientRect().top;
        active = target && top >= props.headingOffset - 1 && top < root.clientHeight
          ? target : items[items.length - 1];
      }
      if (active) setCurrIndex(active.index);
    }, 100);
    handleScroll();
    if (props.mobile) return;
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      handleScroll.cancel();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [items, props.mobile, props.headingOffset]);

  useEffect(() => {
    const container = document.getElementById(props.mobile ? "mobile-toc-container" : "toc-container");
    const link = container?.querySelector(".title-anchor.active");
    if (!container || !link) return;
    const row = link.getBoundingClientRect();
    const box = container.getBoundingClientRect();
    const header = container.querySelector(".toc-heading")?.clientHeight ?? 0;
    if (row.top < box.top + header || row.bottom > box.bottom) {
      container.scrollTop += row.top - box.top - (box.height - row.height) / 2;
    }
  }, [currIndex, props.mobile]);

  useEffect(() => {
    if (props.mobile) return;
    const jumpHash = () => {
      const raw = window.location.hash.replace(/^#/, "");
      if (!raw) return;
      const item = findNavItemByHash(items, raw);
      if (item) {
        void scrollToNavHeading(item, items, props.headingOffset);
        return;
      }
      const el = findHeadingElByHash(raw);
      if (el) {
        void scrollElUntilSettled(el, props.headingOffset);
      }
    };
    jumpHash();
    window.addEventListener("hashchange", jumpHash);
    return () => {
      window.removeEventListener("hashchange", jumpHash);
    };
  }, [items, props.headingOffset, props.mobile]);
  const jumpToItem = (each: NavItem) => {
    updateHash(each.anchor || each.text);
    setCurrIndex(each.index);
    void scrollToNavHeading(each, items, props.headingOffset);
    props.onNavigate?.(each);
  };

  const base = items.reduce((level, item) => Math.min(level, item.level), 6);
  const res = [];
  for (const each of items) {
    if (parents[each.index]?.some((i) => folded.has(i))) continue;
    const branch = items[each.index + 1]?.level > each.level;
    const closed = folded.has(each.index);
    const label =
      locale === "en"
        ? closed
          ? "Expand"
          : "Collapse"
        : locale === "zh-TW"
          ? closed
            ? "展開"
            : "收合"
          : closed
            ? "展开"
            : "收起";
    const cls = `title-anchor title-level${each.level} ${
      currIndex == each.index ? "active" : ""
    }`;
    const mathHtml = each.mathHtml;
    res.push(
      <div key={each.index} className="toc-line">
        {branch && (
          <button
            type="button"
            aria-label={label + " " + each.text}
            aria-expanded={!closed}
            onClick={() =>
              setFolded((prev) => {
                const next = new Set(prev);
                if (next.has(each.index)) next.delete(each.index);
                else next.add(each.index);
                return next;
              })
            }
          >
            {closed ? "▸" : "▾"}
          </button>
        )}
        <a
          className={cls}
          style={{ paddingInlineStart: 1 + Math.min(4, each.level - base) * 0.8 + "rem" }}
          data-id={each.text}
          href={headingHashHref(each.anchor || each.text)}
          aria-current={currIndex == each.index ? "true" : undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            jumpToItem(each);
          }}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Spacebar") {
              e.preventDefault();
              jumpToItem(each);
            }
          }}
        >
          {mathHtml != null ? <span dangerouslySetInnerHTML={{ __html: mathHtml }} /> : each.text}
        </a>
      </div>,
    );
  }

  return (
    <>
      <div className="toc-heading">
        {props.mobile ? (
          <strong>{t("toc")}</strong>
        ) : (
          <button type="button" onClick={() => {
            replaceSection("");
            scrollTo(window, {
              top: 0,
              easing: "ease-in-out",
              duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500,
            });
          }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 6h.5M3 12h.5M3 18h.5M8 6h13M8 12h13M8 18h9" />
            </svg>
            {t("toc")}
          </button>
        )}
        <small>{Math.max(1, currIndex + 1)} / {items.length}</small>
        {props.mobile && <button type="button" className="vb-drawer-close" aria-label={t("closeToc")} onClick={props.onClose} />}
        <i aria-hidden="true" style={{ width: 100 * Math.max(1, currIndex + 1) / Math.max(1, items.length) + "%" }} />
      </div>
      <nav className="markdown-navigation" aria-label={t("toc")}>{res}</nav>
    </>
  );
}
