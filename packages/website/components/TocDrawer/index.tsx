import { useEffect, useRef, useState } from "react";
import { showDrawer } from "../../utils/drawer";
import { useLocale } from "../../utils/localeContext";
import { usePageScrollLock } from "../../utils/pageScrollLock";
import MarkdownTocBar from "../MarkdownTocBar";
import {
  shouldShowMobileTocFab,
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
  const ref = useRef<HTMLDialogElement>(null);
  const visible = shouldShowMobileTocFab(props.content);
  usePageScrollLock(open && visible);
  useEffect(() => {
    if (open && ref.current) return showDrawer(ref.current, () => setOpen(false));
    if (!visible) setOpen(false);
  }, [open, visible]);
  if (!visible) return null;

  return (
    <div className={TOC_DRAWER_ROOT_CLASS + " lg:hidden"}>
      <button
        type="button"
        data-toc-fab
        className={TOC_DRAWER_FAB_CLASS + " dark:nav-shadow-dark text-gray-600 rounded-xl transition-colors dark:bg-dark dark:text-dark"}
        aria-label={t("openToc")}
        aria-expanded={open}
        aria-controls={TOC_DRAWER_PANEL_ID}
        title={t("openToc")}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M3 6h.5M3 12h.5M3 18h.5M8 6h13M8 12h13M8 18h9" />
        </svg>
      </button>
      <dialog
        ref={ref}
        id={TOC_DRAWER_PANEL_ID}
        data-toc-drawer={open || undefined}
        data-side="right"
        className={TOC_DRAWER_PANEL_CLASS + " vb-drawer toc-mobile"}
        aria-label={t("toc")}
      >
        <div id="mobile-toc-container" tabIndex={-1} className="vb-drawer-scroll">
          {open && <MarkdownTocBar
            content={props.content}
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
