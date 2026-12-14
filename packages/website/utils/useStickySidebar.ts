import { useEffect } from "react";
import Headroom from "headroom.js";

export function useStickySidebar(id: string, showSubMenu: "true" | "false") {
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const addNoSubmenu = showSubMenu !== "true";
    if (addNoSubmenu) {
      el.classList.add("no-submenu");
    } else {
      el.classList.remove("no-submenu");
    }
    const headroom = new Headroom(el, {
      classes: {
        initial: "side-bar",
        pinned: "side-bar-pinned",
        unpinned: "side-bar-unpinned",
        top: "side-bar-top",
        notTop: "side-bar-not-top",
      },
    });
    headroom.init();
    return () => {
      try {
        headroom.destroy();
      } catch {
        // Ignore Headroom destroy errors if init aborted or element detached
      }
      if (addNoSubmenu) {
        el.classList.remove("no-submenu");
      }
    };
  }, [id, showSubMenu]);
}
