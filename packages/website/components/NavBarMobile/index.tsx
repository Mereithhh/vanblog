import Link from "next/link";
import { useRouter } from "next/router";
import { useContext, useEffect, useLayoutEffect, useRef } from "react";
import { MenuItem } from "../../api/getAllData";
import { showDrawer } from "../../utils/drawer";
import { useLocale } from "../../utils/localeContext";
import { usePageScrollLock } from "../../utils/pageScrollLock";
import { ThemeContext } from "../../utils/themeContext";
import { ProfileImage } from "../ImageBox/ResilientImage";
import { describeNavMenu, isExternalNavHref, NavItemState, withNavCurrentClass } from "../NavBar/active";

// Adopt the native dialog and install cancel handlers in one commit.
// A passive effect leaves a frame where Escape can close it before React reopens it.
const useDrawerLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

const paths: Record<string, string> = {
  "/": "M3 10 12 3l9 7v10H15v-7H9v7H3Z",
  "/tag": "M3 3h9l10 10-9 9L3 12Z M8 8h.1",
  "/category": "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "/timeline": "M3 11a9 9 0 1 1 2 7M3 5v6h5M12 7v5l3 2",
  "/link": "M9 15l6-6m-4-2 2-2a4.25 4.25 0 0 1 6 6l-2 2m-4 4-2 2a4.25 4.25 0 0 1-6-6l2-2",
  "/about": "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0",
  "/feed.xml": "M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9M6 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  "/admin": "M13 4H4v16h16v-9M10 14l4-1 8-8-3-3-8 8Z",
  external: "M6 18 18 6M7 6h11v11",
  page: "M5 3h9l5 5v13H5ZM14 3v5h5M9 12h6M9 16h4",
};

function Icon({ href }: { href: string }) {
  const path = isExternalNavHref(href) ? "/link" : href.split(/[?#]/)[0];
  return (
    <svg aria-hidden="true" className={href === "external" ? "vb-external" : undefined}
      viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={paths[path] || paths.page} />
    </svg>
  );
}

export default function NavBarMobile(props: {
  isOpen: boolean;
  setIsOpen: (i: boolean) => void;
  siteName: string;
  logo: string;
  logoDark: string;
  showRSS: "true" | "false";
  demoLogin?: boolean;
  showAdminButton: "true" | "false";
  menus: MenuItem[];
}) {
  const { asPath } = useRouter();
  const showLogin = props.demoLogin || props.showAdminButton === "true";
  const { t, translateMenu } = useLocale();
  const { theme } = useContext(ThemeContext);
  const { isOpen, setIsOpen } = props;
  const ref = useRef<HTMLDialogElement>(null);
  usePageScrollLock(isOpen);
  useDrawerLayout(() => {
    document.dispatchEvent(new Event("vanblog:nav-ready"));
    if (ref.current?.open) setIsOpen(true);
  }, [setIsOpen]);
  useDrawerLayout(() => {
    if (isOpen && ref.current) return showDrawer(ref.current, () => setIsOpen(false));
  }, [isOpen, setIsOpen]);

  function renderItems(items: NavItemState[], nested = false) {
    return (
      <ul>
        {items.map((state, i) => {
          const external = isExternalNavHref(state.href);
          const Tag = external ? "a" : Link;
          return (
            <li key={i}>
              <Tag {...(external ? {} : { prefetch: false })} href={state.href} aria-current={state.ariaCurrent}
                className={withNavCurrentClass("vb-drawer-link", state.current, "sidebar")}
                target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}
                onClick={() => setIsOpen(false)}>
                {!nested && <Icon href={state.href} />}
                {translateMenu(state.name)}
                {external && <Icon href="external" />}
              </Tag>
              {!!state.children?.length && renderItems(state.children, true)}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <dialog ref={ref} suppressHydrationWarning id="nav-mobile" className="vb-drawer" aria-label={t("menu")}>
      <div className="vb-drawer-head">
        <ProfileImage loading="lazy" name={props.siteName} size={36} className="vb-drawer-logo" rounded
          src={(theme.includes("dark") && props.logoDark) || props.logo} fallbackSrc={props.logo} />
        <strong>{props.siteName}</strong>
        <button type="button" className="vb-drawer-close" aria-label={t("closeMenu")} onClick={() => setIsOpen(false)} />
      </div>
      <nav className="vb-drawer-scroll">
        {renderItems(describeNavMenu(props.menus, asPath, "sidebar"))}
      </nav>
      {(props.showRSS === "true" || showLogin) && (
        <div className="vb-drawer-foot">
          {props.showRSS === "true" && <a className="vb-drawer-link" href="/feed.xml" onClick={() => setIsOpen(false)}>
            <Icon href="/feed.xml" />RSS
          </a>}
          {showLogin && <a className="vb-drawer-link" href={props.demoLogin ? "/admin/user/login" : "/admin"} target="_blank" rel="noopener noreferrer" onClick={() => setIsOpen(false)}>
            <Icon href="/admin" />{t(props.demoLogin ? "tryAdmin" : "admin")}
          </a>}
        </div>
      )}
    </dialog>
  );
}
