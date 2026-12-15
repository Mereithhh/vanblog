import { t, type SiteLocale } from "../../utils/i18n";
import { BytemdPlugin } from "bytemd";
import { visit } from "unist-util-visit";
import copy from 'copy-to-clipboard';
import toast from "react-hot-toast";
import {
  CODE_COPY_CLASS,
  CODE_COPY_LABEL,
  readCodeFromCopyButton,
} from "./codeCopyA11y";
import {
  CODE_BLOCK_LINE_NUMBERS_CLASS,
  applyLineNumbersToCodeNode,
} from "./codeBlockLines";

export {
  CODE_BLOCK_LINE_NUMBERS_CLASS,
  CODE_LINE_CLASS,
  CODE_LINE_CONTENT_CLASS,
  CODE_LINE_NUMBER_CLASS,
  applyLineNumbersToCodeNode,
  wrapCodeChildrenWithLineNumbers,
} from "./codeBlockLines";

export { CODE_COPY_CLASS, CODE_COPY_LABEL, readCodeFromCopyButton };
export {
  CODE_COPY_CONTROL,
  codeCopyIsKeyboardActivatable,
  describeCodeCopyControl,
} from "./codeCopyA11y";

export const codeBlockPlugin = (locale: SiteLocale = "zh-CN") => (tree) => {
  visit(tree, (node) => {
    if (node.type === "element" && node.tagName === "pre") {
      const code = node.children.find((child: any) => child.tagName === "code");
      if (!code) return; // Plain HTML <pre> is not a Markdown fence.
      const codeProperties = code.properties || {};
      let language = "";
      if (codeProperties.className) {
        for (const each of codeProperties.className) {
          if (each.startsWith("language-")) {
            language = each.replace("language-", "");
            break;
          }
        }
      }
      if (language === "mermaid") return;
      applyLineNumbersToCodeNode(code);
      // 复制按钮
      const codeCopyBtn = {
        type: "element",
        tagName: "button",
        properties: {
          class: CODE_COPY_CLASS,
          type: "button",
          ariaLabel: t("copyCode", locale),
          title: t("copyCode", locale),
        },
        children: [],
      };
      const languageTag = {
        type: "element",
        tagName: "span",
        properties: {
          class: "language-tag",
        },
        children: [
          {
            type: "text",
            value: language,
          },
        ],
      };
      // 上方右侧 header
      const headerRight = {
        type: "element",
        tagName: "div",
        properties: {
          class: "header-right flex",

        },
        children: [languageTag, codeCopyBtn],
      };
      // 包裹的 div
      const wrapperDiv = {
        type: "element",
        tagName: "div",
        properties: {
          class: `code-block-wrapper relative ${CODE_BLOCK_LINE_NUMBERS_CLASS}`,
        },
        children: [headerRight, ...node.children],
      };
      node.children = [wrapperDiv];
    }
    if (node.type === "element" && node.tagName === "code") {
      if (!node?.properties?.className?.includes("hljs")) {
        node.properties.className = [
          "code-inline",
          ...(node?.properties?.className || []),
        ];
      }
    }
  });
};

export function copyCodeFromButton(
  copyBtn: Parameters<typeof readCodeFromCopyButton>[0],
  deps: {
    copy: (text: string) => boolean | void;
    toastSuccess: (message: string, opts?: { className: string }) => void;
  } = {
    copy,
    toastSuccess: (message, opts) => toast.success(message, opts),
  }
) {
  const code = readCodeFromCopyButton(copyBtn);
  if (deps.copy(code) === false) {
    toast.error(t("copyFailed", document.documentElement.lang));
    return;
  }
  deps.toastSuccess(t("codeCopied", typeof document === "undefined" ? "zh-CN" : document.documentElement.lang), {
    className: "toast",
  });
}

export const onClickCopyCode = (e: Event) => {
  const copyBtn = (e.currentTarget || e.target) as HTMLElement;
  copyCodeFromButton(copyBtn);
}

export function bindCodeCopyButtons(markdownBody: ParentNode) {
  markdownBody.querySelectorAll(".code-block-wrapper").forEach((codeBlock) => {
    const copyBtn = codeBlock.querySelector(`.${CODE_COPY_CLASS}`);
    if (!copyBtn) return;
    copyBtn.removeEventListener("click", onClickCopyCode);
    copyBtn.addEventListener("click", onClickCopyCode);
  });
}

export function customCodeBlock(locale: SiteLocale = "zh-CN"): BytemdPlugin {
  return {
    rehype: (processor) =>
      processor.use(() => codeBlockPlugin(locale)),
    viewerEffect: ({ markdownBody }) => {
      bindCodeCopyButtons(markdownBody);
    }
  };
}
