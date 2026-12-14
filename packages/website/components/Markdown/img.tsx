import type { BytemdPlugin } from "bytemd";
import { visit } from "unist-util-visit";
import zoom from "medium-zoom";
import copy from "copy-to-clipboard";
import toast from "react-hot-toast";
import { t, type SiteLocale } from "../../utils/i18n";

// Only standalone pictures get a caption and actions. A linked image must
// remain a link, and an inline icon must not turn into a separate figure.
export const imagePlugin = (locale: SiteLocale) => () => (tree) => {
  let first = true;
  visit(tree, "element", (node: any, _index, parent: any) => {
    if (node.tagName !== "img") return;
    const props = node.properties || (node.properties = {});
    if (!props.src) return;
    if (!first && !props.loading) props.loading = "lazy";
    first = false;
    props.decoding = "async";
    if (parent?.tagName === "a" || parent?.tagName === "picture") return;
    const classes = props.className || [];
    props.className = [...(Array.isArray(classes) ? classes : [classes]), "img-zoom"];
    if (parent?.tagName !== "p" || parent.children.length !== 1 || props.align) return;
    props.tabIndex = 0;
    props.role = "button";
    props.ariaLabel = [t("zoomImage", locale), props.alt].filter(Boolean).join(" · ");
    parent.tagName = "figure";
    parent.properties = { className: ["reader-image"] };
    const actions = ["image", "link"].map((kind) => {
      const label = t(kind === "image" ? "copyImage" : "copyLink", locale);
      return {
        type: "element", tagName: "button",
        properties: { type: "button", className: ["reader-copy-" + kind], title: label, ariaLabel: label },
        children: [],
      };
    });
    parent.children.push({
      type: "element", tagName: "span", properties: { className: ["reader-image-actions"] }, children: actions,
    });
    if (props.title) {
      parent.children.push({
        type: "element", tagName: "figcaption", properties: {},
        children: [{ type: "text", value: props.title }],
      });
    }
  });
};

async function toPng(image: HTMLImageElement) {
  const src = image.currentSrc || image.src;
  let source = image;
  if (new URL(src).origin !== location.origin && !src.startsWith("data:")) {
    source = new Image();
    source.crossOrigin = "anonymous";
    source.src = src;
  }
  await source.decode();
  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  canvas.getContext("2d").drawImage(source, 0, 0);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject()), "image/png")
  );
}

export function Img(locale: SiteLocale = "zh-CN"): BytemdPlugin {
  return {
    rehype: (processor) => processor.use(imagePlugin(locale)),
    viewerEffect: ({ markdownBody }) => {
      const pictures = markdownBody.querySelectorAll<HTMLImageElement>("img.img-zoom");
      const viewer = zoom(pictures, { margin: 16 });
      const onKeyDown = (event: KeyboardEvent) => {
        const target = event.target;
        if (!(target instanceof HTMLImageElement) || !target.matches(".reader-image > img")) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        void viewer.open({ target });
      };
      const onCopy = async (event: MouseEvent) => {
        const button = (event.target as Element).closest(".reader-image-actions button");
        const image = button?.closest(".reader-image")?.querySelector("img");
        if (!image?.src) return;
        const asLink = button.classList.contains("reader-copy-link");
        try {
          if (asLink) {
            const url = image.currentSrc || image.src;
            if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
            else if (!copy(url)) throw new Error();
          } else {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng(image) })]);
          }
          toast.success(t(asLink ? "imageLinkCopied" : "copySuccess", locale));
        } catch {
          toast.error(t(asLink ? "copyFailed" : "imageCopyFailed", locale));
        }
      };
      markdownBody.addEventListener("keydown", onKeyDown);
      markdownBody.addEventListener("click", onCopy);
      return () => {
        markdownBody.removeEventListener("keydown", onKeyDown);
        markdownBody.removeEventListener("click", onCopy);
        viewer.detach();
      };
    },
  };
}
