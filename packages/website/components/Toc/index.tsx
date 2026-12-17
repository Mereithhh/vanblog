import { useStickySidebar } from "../../utils/useStickySidebar";
import type { NavItem } from "../MarkdownTocBar/tools";
import MarkdownTocBar from "../MarkdownTocBar";
export default function (props: {
  items: NavItem[];
  showSubMenu: "true" | "false";
}) {
  useStickySidebar("toc-card", props.showSubMenu);
  return (
    <div className="sticky" id="toc-card">
      <div
        id="toc-container"
        className="bg-white card-shadow dark:card-shadow-dark dark:bg-dark overflow-y-auto"
      >
        <MarkdownTocBar items={props.items} headingOffset={56} />
      </div>
    </div>
  );
}
