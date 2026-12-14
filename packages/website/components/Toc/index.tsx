import { useStickySidebar } from "../../utils/useStickySidebar";
import MarkdownTocBar from "../MarkdownTocBar";
export default function (props: {
  content: string;
  showSubMenu: "true" | "false";
}) {
  useStickySidebar("toc-card", props.showSubMenu);
  return (
    <div className="sticky" id="toc-card">
      <div
        id="toc-container"
        className="bg-white card-shadow dark:card-shadow-dark dark:bg-dark overflow-y-auto"
      >
        <MarkdownTocBar content={props.content} headingOffset={56} />
      </div>
    </div>
  );
}
