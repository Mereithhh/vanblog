import { useEffect } from "react";
import Headroom from "headroom.js";
import MarkdownTocBar from "../MarkdownTocBar";
export default function (props: {
  content: string;
  showSubMenu: "true" | "false";
}) {
  useEffect(() => {
    const el = document.getElementById("toc-card");
    if (!el) return;
    const headroom = new Headroom(el, {
      classes: {
        initial: props.showSubMenu === "true" ? "side-bar" : "side-bar no-submenu",
        pinned: "side-bar-pinned",
        unpinned: "side-bar-unpinned",
        top: "side-bar-top",
        notTop: "side-bar-not-top",
      },
    });
    headroom.init();
    return () => headroom.destroy();
  }, [props.showSubMenu]);
  return (
    <div className="sticky" id="toc-card">
      <div
        id="toc-container"
        className="bg-white card-shadow dark:card-shadow-dark ml-2 dark:bg-dark overflow-y-auto pb-2"
      >
        <MarkdownTocBar content={props.content} headingOffset={56} />
      </div>
    </div>
  );
}
