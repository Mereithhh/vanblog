import { useEffect, useMemo, useState } from "react";
import throttle from "lodash/throttle";
import { NavItem } from "./tools";
import { scrollTo } from "../../utils/scroll";
import { scrollElUntilSettled, scrollToNavHeading } from "./scrollToHeading";
import { renderTocLabelHtml, tocLabelNeedsMath } from "./tocMath";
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
  onNavigate?: (item: NavItem) => void;
}) {
  const { items } = props;
  const { t } = useLocale();
  const [currIndex, setCurrIndex] = useState(-1);

  const updateHash = (hash: string) => {
    if (!hash || typeof window === "undefined") return;
    const next = headingHashHref(hash);
    if (decodeHeadingHash(window.location.hash) === decodeHeadingHash(next)) {
      return;
    }
    window.history.replaceState(window.history.state, "", next);
  };
  // The sticky rail stays mounted on small screens. Let it track the document
  // once, even while its mobile counterpart is open.
  useEffect(() => {
    if (props.mobile) return;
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
      if (active) setCurrIndex(active.index);
    }, 100);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      handleScroll.cancel();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [items, props.mobile, props.headingOffset]);

  useEffect(() => {
    if (props.mobile) return;
    const container = document.getElementById("toc-container");
    const link = container?.querySelector(".title-anchor.active");
    if (!container || !link) return;
    const row = link.getBoundingClientRect();
    const box = container.getBoundingClientRect();
    if (row.top < box.top || row.bottom > box.bottom) {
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
  const labelHtml = useMemo(
    () =>
      items.map((each) =>
        tocLabelNeedsMath(each.text) ? renderTocLabelHtml(each.text) : null
      ),
    [items]
  );

  const jumpToItem = (each: NavItem) => {
    updateHash(each.text);
    void scrollToNavHeading(each, items, props.headingOffset);
    props.onNavigate?.(each);
  };

  const res = [];
  for (const each of items) {
    const cls = `title-anchor title-level${each.level} ${
      currIndex == each.index ? "active" : ""
    }`;
    const mathHtml = labelHtml[each.index];
    res.push(
      <a
        key={each.index}
        className={cls}
        data-id={each.text}
        href={headingHashHref(each.text)}
        aria-current={currIndex == each.index ? "true" : undefined}
        onClick={(e) => {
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
        {mathHtml != null ? (
          <span dangerouslySetInnerHTML={{ __html: mathHtml }} />
        ) : (
          each.text
        )}
      </a>
    );
  }

  return (
    <>
      <div className="relative" style={{ position: "relative" }}>
        {props.mobile ? (
          <>
            <h2
              style={{ fontWeight: 600, fontSize: "1.5em", marginBottom: 4 }}
              className="text-gray-700 dark:text-dark "
            >
              {t("toc")}
            </h2>
          </>
        ) : (
          <button
            type="button"
            className="block w-full text-center text-lg font-medium mt-4 text-gray-700 dark:text-dark cursor-pointer"
            onClick={() => {
              scrollTo(window, {
                top: 0,
                easing: "ease-in-out",
                duration: 800,
              });
            }}
          >
            {t("toc")}
          </button>
        )}

        <div className="markdown-navigation" style={{ position: "relative" }}>
          {res}
        </div>
        <div style={{ marginBottom: 10, marginTop: -2 }} />
      </div>
    </>
  );
}
