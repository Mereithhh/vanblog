import Link from "next/link";
import { useRouter } from "next/router";
import { CSSProperties, FormEvent, KeyboardEvent, useState } from "react";
import {
  PAGE_NAV_ITEM_ATTR,
  PAGE_NAV_LABEL,
  PageNavNode,
  describePageNav,
  handlePageNavKeyDown,
} from "./a11y";

import { PageItem, PageNavProps } from "./core";
import {
  pageNavControlClass,
  pageNavEllipsisCls,
  pageNavJumpFormCls,
  pageNavJumpGoCls,
  pageNavJumpInputCls,
  pageNavNumberClass,
} from "./classes";
import {
  PAGE_NAV_JUMP_GO_LABEL,
  PAGE_NAV_JUMP_INPUT_ATTR,
  PAGE_NAV_JUMP_INPUT_ID,
  PAGE_NAV_JUMP_INPUT_LABEL,
  PAGE_NAV_JUMP_LABEL,
  PAGE_NAV_JUMP_PREFIX,
  PAGE_NAV_JUMP_UNIT,
  describePageNavJump,
  handlePageNavJumpKeyDown,
  handlePageNavJumpSubmit,
  shouldShowPageNavJump,
} from "./jump";
import { useLocale } from "../../utils/localeContext";

const commonStyle: CSSProperties = {
  height: "28px",
  width: "28px",
  borderRadius: "4px",
  fontSize: "14px",
};

const renderNode = (node: PageNavNode) => {
  if (node.kind === "ellipsis") {
    return (
      <span aria-hidden="true">
        <div style={commonStyle} className={pageNavEllipsisCls}>
          {node.content}
        </div>
      </span>
    );
  }
  if (node.kind === "disabled") {
    return (
      <span aria-disabled="true" aria-label={node.ariaLabel}>
        <div style={commonStyle} className={pageNavControlClass(true)}>
          {node.content}
        </div>
      </span>
    );
  }
  const innerClass =
    node.type === "link" || node.type === "link-cur"
      ? pageNavNumberClass(node.type === "link-cur")
      : pageNavControlClass(false);
  return (
    <Link
      href={node.href as string}
      aria-current={node.ariaCurrent}
      aria-label={node.ariaLabel}
      {...{ [PAGE_NAV_ITEM_ATTR]: "" }}
    >
      <div style={commonStyle} className={innerClass}>
        {node.content}
      </div>
    </Link>
  );
};

const onPageNavKeyDown = (event: KeyboardEvent<HTMLElement>) => {
  handlePageNavKeyDown(event);
};

const PageNavJump = (props: PageNavProps) => {
  const { t, tf, locale } = useLocale();
  const router = useRouter();
  const [raw, setRaw] = useState("");
  const [invalid, setInvalid] = useState(false);
  const model = describePageNavJump(props);
  const go = (href: string) => {
    void router.push(href);
  };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    setInvalid(!handlePageNavJumpSubmit(event, raw, props, go).ok);
  };
  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const result = handlePageNavJumpKeyDown(event, raw, props, go);
    if (result) setInvalid(!result.ok);
  };
  return (
    <form
      className={pageNavJumpFormCls + " flex-wrap justify-center"}
      aria-label={locale === "zh-CN" ? PAGE_NAV_JUMP_LABEL : t("jumpLabel")}
      noValidate
      onSubmit={onSubmit}
    >
      <label htmlFor={PAGE_NAV_JUMP_INPUT_ID}>
        {locale === "zh-CN" ? PAGE_NAV_JUMP_PREFIX : t("jumpPrefix")}
      </label>
      <input
        id={PAGE_NAV_JUMP_INPUT_ID}
        type="number"
        min={model.input.min}
        max={model.input.max}
        step={model.input.step}
        inputMode="numeric"
        aria-label={locale === "zh-CN" ? PAGE_NAV_JUMP_INPUT_LABEL : t("pageNumber")}
        aria-invalid={invalid}
        aria-describedby={invalid ? "page-jump-error" : undefined}
        className={pageNavJumpInputCls}
        value={raw}
        onChange={(event) => { setRaw(event.target.value); setInvalid(false); }}
        onKeyDown={onInputKeyDown}
        {...{ [PAGE_NAV_JUMP_INPUT_ATTR]: "" }}
      />
      {(locale === "zh-CN" ? PAGE_NAV_JUMP_UNIT : t("jumpUnit")) ? (
        <span aria-hidden="true">
          {locale === "zh-CN" ? PAGE_NAV_JUMP_UNIT : t("jumpUnit")}
        </span>
      ) : null}
      <button type="submit" aria-label={locale === "zh-CN" ? PAGE_NAV_JUMP_GO_LABEL : t("jumpGo")} className={pageNavJumpGoCls}>
        {locale === "zh-CN" ? PAGE_NAV_JUMP_GO_LABEL : t("jumpGo")}
      </button>
      {invalid && (
        <span id="page-jump-error" role="alert" className="basis-full text-center text-red-700 dark:text-red-300">
          {tf("pageInvalid", { max: model.input.max })}
        </span>
      )}
    </form>
  );
};

export const RenderItemList = (props: { items: PageItem[]; jump?: PageNavProps }) => {
  const nodes = describePageNav(props.items);
  const jump = props.jump;
  const showJump =
    jump != null && shouldShowPageNavJump(jump.total, jump.pageSize);
  return (
    <nav aria-label={PAGE_NAV_LABEL} onKeyDown={onPageNavKeyDown}>
      <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        <ul
          role="list"
          className="inline-flex flex-wrap gap-1 sm:gap-2 list-none justify-center p-0 m-0 text-center"
        >
          {nodes.map((node, index) => (
            <li
              key={`pagenav-${node.type}-${node.page}-${index}`}
              className="inline-flex"
              aria-hidden={node.ariaHidden || undefined}
            >
              {renderNode(node)}
            </li>
          ))}
        </ul>
        {showJump && jump ? <PageNavJump {...jump} /> : null}
      </div>
    </nav>
  );
};
