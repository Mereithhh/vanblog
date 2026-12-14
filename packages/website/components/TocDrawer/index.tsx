import { useEffect, useMemo, useRef, useState } from "react";
import { showDrawer } from "../../utils/drawer";
import { useLocale } from "../../utils/localeContext";
import { usePageScrollLock } from "../../utils/pageScrollLock";
import TocList from "../MarkdownTocBar/core";
import { parseNavStructure } from "../MarkdownTocBar/tools";
import {
  TOC_DRAWER_FAB_CLASS,
  TOC_DRAWER_PANEL_CLASS,
  TOC_DRAWER_PANEL_ID,
  TOC_DRAWER_ROOT_CLASS,
} from "./model";

export default function TocDrawer(props: {
  content: string;
  headingOffset?: number;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const intro = useRef<HTMLSpanElement>(null);
  const [floating, setFloating] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const items = useMemo(() => parseNavStructure(props.content), [props.content]);
  const visible = items.length > 0;
  usePageScrollLock(open && visible);
  useEffect(() => {
    if (open && ref.current) return showDrawer(ref.current, () => setOpen(false));
    if (!visible) setOpen(false);
  }, [open, visible]);
  useEffect(() => {
    if (!intro.current || !visible || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setFloating(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(intro.current);
    return () => observer.disconnect();
  }, [visible]);
  if (!visible) return null;

  return (
    <div className={TOC_DRAWER_ROOT_CLASS + " lg:hidden"}>
      <span className="toc-intro" ref={intro}>
        <button
          type="button"
          data-toc-fab
          className={floating
            ? TOC_DRAWER_FAB_CLASS + " dark:nav-shadow-dark text-gray-600 rounded-xl transition-colors dark:bg-dark dark:text-dark"
            : "toc-inline"}
          aria-label={t("openToc")}
          aria-expanded={open}
          aria-controls={TOC_DRAWER_PANEL_ID}
          title={t("openToc")}
          onClick={() => setOpen(true)}
        >
          <svg viewBox="0 0 24 24" width={floating ? 22 : 16} height={floating ? 22 : 16}
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 6h.5M3 12h.5M3 18h.5M8 6h13M8 12h13M8 18h9" />
          </svg>
          {!floating && <>{t("toc")} <span>{items.length}</span></>}
        </button>
      </span>
      <dialog
        ref={ref}
        id={TOC_DRAWER_PANEL_ID}
        data-toc-drawer={open || undefined}
        data-side="right"
        className={TOC_DRAWER_PANEL_CLASS + " vb-drawer toc-mobile"}
        aria-label={t("toc")}
      >
        <div id="mobile-toc-container" tabIndex={-1} className="vb-drawer-scroll">
          {open && <TocList
            items={items}
            headingOffset={props.headingOffset ?? 56}
            mobile
            onClose={() => setOpen(false)}
            onNavigate={() => setOpen(false)}
          />}
        </div>
      </dialog>
    </div>
  );
}
