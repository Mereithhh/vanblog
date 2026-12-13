import { useEffect, useMemo, useState } from "react";
import throttle from "lodash/throttle";
import { getEl, NavItem } from "./tools";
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
    window.history.replaceState(null, "", next);
  }
  const handleScroll = throttle((ev: Event) => {
    ev.stopPropagation();
    ev.preventDefault();

    let top: any = null;
    let topEl: any = null;
    let lastMin = 9999999999;
    for (const each of items) {
      const el: any = getEl(each, items);

      if (!topEl) {
        top = each;
        topEl = el;
      }
      if (el) {
        const scrollTop =
          window.pageYOffset ||
          document.documentElement.scrollTop ||
          document.body.scrollTop ||
          0;
        const v = Math.abs(scrollTop + props.headingOffset - el.offsetTop);
        if (v <= lastMin) {
          lastMin = v;
          top = each;
          topEl = el;
        }
      }
    }
    setCurrIndex(top.index);
    updateHash(top.text);
  }, 100);

  
  useEffect(() => {
    updateTocScrollbar();
  }, [currIndex, props.headingOffset]);

  const updateTocScrollbar = () => {
    const el = document.querySelector(
      "#toc-container > div > div.markdown-navigation > .title-anchor.active"
    ) as HTMLElement;

    const container = document.querySelector("#toc-container");
    if (el && container) {
      let to = (el as any)?.offsetTop;
      if (to <= props.headingOffset) {
        to = 0;
      } else {
        to = to - 100;
      }
      scrollTo(container, {
        top: to,
        behavior: "smooth",
      });
    }
    // console.log(el?.offsetTop);
  };

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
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
  }, [items, props.headingOffset]);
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
          <div
            className="text-center text-lg font-medium mt-4 text-gray-700 dark:text-dark cursor-pointer"
            onClick={() => {
              scrollTo(window, {
                top: 0,
                easing: "ease-in-out",
                duration: 800,
              });
            }}
          >
            {t("toc")}
          </div>
        )}

        <div className="markdown-navigation" style={{ position: "relative" }}>
          {res}
        </div>
        <div style={{ marginBottom: 10, marginTop: -2 }} />
      </div>
    </>
  );
}
