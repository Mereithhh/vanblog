import { usePageScrollLock } from "../../utils/pageScrollLock";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { searchArticles } from "../../api/search";
import type { Article } from "../../types/article";
import ArticleList from "../ArticleList";
import KeyCard from "../KeyCard";
import { useLocale } from "../../utils/localeContext";
import {
  SEARCH_CLEAR_BUTTON_CLASS,
  SEARCH_CLEAR_LABEL,
  SEARCH_DIALOG_INPUT_ATTR,
  SEARCH_DIALOG_LABEL,
  SEARCH_ICON_STROKE_WIDTH,
  SEARCH_INPUT_CLASS,
  SEARCH_INPUT_LABEL,
  SEARCH_RESULT_ATTR,
  SEARCH_RESULTS_LABEL,
  describeSearchDialog,
  focusSearchDialogInput,
  handleSearchDialogKeyDown,
  handleSearchShortcutKeyDown,
  openSearchFromUserGesture,
} from "./a11y";

export type SearchCardHandle = {
  openFromUserGesture: (trigger?: HTMLElement) => boolean;
};

const SearchCard = forwardRef<
  SearchCardHandle,
  {
    visible: boolean;
    setVisible: (v: boolean) => void;
    openArticleLinksInNewWindow: boolean;
  }
>(function SearchCard(props, ref) {
  const { t, locale } = useLocale();
  const [result, setResult] = useState<Article[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const opener = useRef<HTMLElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const visibleRef = useRef(props.visible);
  const setVisibleRef = useRef(props.setVisible);
  visibleRef.current = props.visible;
  setVisibleRef.current = props.setVisible;

  usePageScrollLock(props.visible);
  const closeSearch = () => {
    setVisibleRef.current(false);
  };

  const openFromUserGesture = (trigger?: HTMLElement) => {
    if (!visibleRef.current) {
      opener.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    }
    return openSearchFromUserGesture({
      overlay: overlayRef.current,
      dialog: innerRef.current,
      input: inputRef.current,
      setVisible: (v) => setVisibleRef.current(v),
    });
  };

  useImperativeHandle(ref, () => ({
    openFromUserGesture,
  }));

  const openSearch = () => {
    openFromUserGesture();
  };

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const shortcut = handleSearchShortcutKeyDown({
        key: ev.key,
        ctrlKey: ev.ctrlKey,
        metaKey: ev.metaKey,
        visible: visibleRef.current,
        preventDefault: () => ev.preventDefault(),
        onOpen: openSearch,
        onClose: closeSearch,
      });
      if (shortcut) return;
      if (!visibleRef.current || !innerRef.current) return;
      handleSearchDialogKeyDown({
        key: ev.key,
        shiftKey: ev.shiftKey,
        visible: true,
        currentTarget: innerRef.current,
        target: ev.target,
        preventDefault: () => ev.preventDefault(),
      });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useLayoutEffect(() => {
    if (props.visible) {
      focusSearchDialogInput({
        querySelector: (selector) =>
          innerRef.current?.querySelector(selector) ?? inputRef.current,
      });
    } else if (opener.current) {
      opener.current.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [props.visible]);

  useEffect(() => {
    setResult([]);
    setFailed(false);
    const active = props.visible && !!search.trim();
    setLoading(active);
    if (!active) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(async () => {
      try {
        const articles = await searchArticles(search.trim(), signal);
        if (!signal.aborted) setResult(articles);
      } catch {
        if (!signal.aborted) setFailed(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, 500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [props.visible, search, retry]);

  const showClear = useMemo(() => !!search.trim(), [search]);
  const renderResult = () => {
    if (failed) {
      return (
        <div className="py-6 text-center" role="alert">
          {t("searchError")}
          <button type="button" className="ml-2 underline" onClick={() => setRetry((n) => n + 1)}>
            {t("retry")}
          </button>
        </div>
      );
    }
    if (result.length) {
      return (
        <div>
          <ArticleList
            showYear={true}
            articles={result}
            query={search.trim()}
            itemAttr={SEARCH_RESULT_ATTR}
            openArticleLinksInNewWindow={props.openArticleLinksInNewWindow}
            onClick={closeSearch}
          ></ArticleList>
        </div>
      );
    } else {
      const text = loading ? t("searching") : showClear ? t("searchNoResult") : t("searchPrompt");
      return (
        <div role="status" className="mt-8 text-center">
          <div className="text-gray-600 dark:text-dark select-none">{text}</div>
        </div>
      );
    }
  };

  return (
    <div
      ref={overlayRef}
      className="fixed w-full h-full top-0 left-0 right-0 bottom-0  justify-center items-center flex"
      style={{
        zIndex: 100,
        backgroundColor: "rgba(0,0,0,0.4)",
        visibility: props.visible ? "visible" : "hidden",
      }}
      onClick={(ev) => {
        if (innerRef.current) {
          if (!innerRef.current.contains(ev.target as Node)) {
            closeSearch();
          }
        }
      }}
    >
      <div
        ref={innerRef}
        role={describeSearchDialog().role}
        aria-modal={props.visible}
        aria-label={locale === "zh-CN" ? SEARCH_DIALOG_LABEL : t("search")}
        aria-hidden={!props.visible}
        className="bg-white w-3/4 p-4 rounded-xl overflow-hidden card-shadow dark:card-shadow-dark transition-all dark:bg-dark"
        style={{
          display: "flex",
          flexDirection: "column",
          minHeight: "min(280px, 100dvh - 2rem)",
          maxHeight: "calc(100dvh - 2rem)",
          minWidth: "min(360px, calc(100vw - 2rem))",
          maxWidth: "710px",
          transform: props.visible ? "scale(100%)" : "scale(0)",
        }}
      >
        <div className="flex items-center shrink-0 dark:text-dark text-gray-600">
          <svg
            viewBox="0 0 1024 1024"
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            p-id="2305"
            width="24"
            height="24"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={SEARCH_ICON_STROKE_WIDTH}
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d="M789.804097 737.772047 742.865042 784.699846 898.765741 940.600545 945.704796 893.672746Z"
              p-id="2306"
            ></path>
            <path
              d="M456.92259 82.893942c-209.311143 0-379.582131 170.282245-379.582131 379.582131s170.270988 379.570875 379.582131 379.570875c209.287607 0 379.558595-170.270988 379.558595-379.570875S666.210197 82.893942 456.92259 82.893942zM770.128989 462.477097c0 172.721807-140.508127 313.229934-313.206398 313.229934-172.720783 0-313.229934-140.508127-313.229934-313.229934s140.508127-313.229934 313.229934-313.229934C629.620861 149.247162 770.128989 289.75529 770.128989 462.477097z"
              p-id="2307"
            ></path>
          </svg>
          <input
            ref={inputRef}
            value={search}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label={locale === "zh-CN" ? SEARCH_INPUT_LABEL : t("searchPlaceholder")}
            {...{ [SEARCH_DIALOG_INPUT_ATTR]: "" }}
            onChange={(ev) => {
              setSearch(ev.currentTarget.value);
              if (ev.currentTarget.value.trim() == "") {
                setResult([]);
              }
            }}
            placeholder={t("searchPlaceholder")}
            className={`min-w-0 w-full ml-2 text-base ${SEARCH_INPUT_CLASS}`}
            style={{
              height: 32,
              appearance: "none",
              border: "none",
              outline: "medium",
              backgroundColor: "inherit",
            }}
          ></input>

          <button
            type="button"
            aria-label={locale === "zh-CN" ? SEARCH_CLEAR_LABEL : t("clearSearch")}
            tabIndex={showClear ? 0 : -1}
            className={SEARCH_CLEAR_BUTTON_CLASS}
            style={{
              visibility: showClear ? "visible" : "hidden",
            }}
            onClick={() => {
              setSearch("");
              setResult([]);
              inputRef.current?.focus();
            }}
          >
            <svg
              viewBox="0 0 1024 1024"
              version="1.1"
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              p-id="2258"
              width="20"
              height="20"
              className="cursor-pointer"
              aria-hidden="true"
            >
              <path
                d="M512 39.384615C250.092308 39.384615 39.384615 250.092308 39.384615 512s210.707692 472.615385 472.615385 472.615385 472.615385-210.707692 472.615385-472.615385S773.907692 39.384615 512 39.384615z m96.492308 488.369231l153.6 153.6c7.876923 7.876923 7.876923 19.692308 0 27.569231l-55.138462 55.138461c-7.876923 7.876923-19.692308 7.876923-27.569231 0L525.784615 610.461538c-7.876923-7.876923-19.692308-7.876923-27.56923 0l-153.6 153.6c-7.876923 7.876923-19.692308 7.876923-27.569231 0L261.907692 708.923077c-7.876923-7.876923-7.876923-19.692308 0-27.569231l153.6-153.6c7.876923-7.876923 7.876923-19.692308 0-27.569231l-155.56923-155.56923c-7.876923-7.876923-7.876923-19.692308 0-27.569231l55.138461-55.138462c7.876923-7.876923 19.692308-7.876923 27.569231 0l155.569231 155.569231c7.876923 7.876923 19.692308 7.876923 27.56923 0l153.6-153.6c7.876923-7.876923 19.692308-7.876923 27.569231 0l55.138462 55.138462c7.876923 7.876923 7.876923 19.692308 0 27.56923l-153.6 153.6c-5.907692 7.876923-5.907692 19.692308 0 27.569231z"
                p-id="2259"
              ></path>
            </svg>
          </button>
          <button type="button" onClick={closeSearch}
            className="shrink-0 ml-1 px-1 h-10 text-sm font-medium hover:underline">
            {t("cancelSearch")}
          </button>
          <KeyCard type="esc" />
        </div>
        <hr className="my-2 dark:border-hr-dark"></hr>
        <div
          className="dark:text-dark"
          aria-label={locale === "zh-CN" ? SEARCH_RESULTS_LABEL : t("results")}
          style={{ minHeight: 0, maxHeight: 400, overflowY: "auto" }}
        >
          {renderResult()}
        </div>
      </div>
    </div>
  );
});

export default SearchCard;
