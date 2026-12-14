import { useEffect } from "react";
import Headroom from "headroom.js";

export function useStickySidebar(id: string, showSubMenu: "true" | "false") {
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const headroom = new Headroom(el, {
      classes: {
        initial: showSubMenu === "true" ? "side-bar" : "side-bar no-submenu",
        pinned: "side-bar-pinned",
        unpinned: "side-bar-unpinned",
        top: "side-bar-top",
        notTop: "side-bar-not-top",
      },
    });
    headroom.init();
    return () => headroom.destroy();
  }, [id, showSubMenu]);
}
