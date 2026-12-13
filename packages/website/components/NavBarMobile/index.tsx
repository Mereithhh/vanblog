import { usePageScrollLock } from "../../utils/pageScrollLock";
import { slide as Menu } from "react-burger-menu";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect } from "react";
import { MenuItem } from "../../api/getAllData";
import { describeNavItem, describeNavMenu, withNavCurrentClass } from "../NavBar/active";
import { useLocale } from "../../utils/localeContext";
export default function (props: {
  isOpen: boolean;
  setIsOpen: (i: boolean) => void;
  showRSS: "true" | "false";
  showFriends: "true" | "false";
  showAdminButton: "true" | "false";
  menus: MenuItem[];
}) {
  const { asPath } = useRouter();
  const { t, translateMenu } = useLocale();
  const { isOpen, setIsOpen } = props;
  usePageScrollLock(isOpen);
  useEffect(() => {
    if (!isOpen) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) setIsOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [isOpen, setIsOpen]);

  const renderItem = useCallback(
    (item: MenuItem, state: ReturnType<typeof describeNavItem>, isSub?: boolean) => {
      const cls = withNavCurrentClass(
        "side-bar-item dark:border-dark-2 dark:hover:bg-dark-2",
        state.current,
        "sidebar"
      );
      if (item.value.includes("http")) {
        return (
          <li className={cls} key={item.id}>
            <a
              className={`w-full inline-block  ${isSub ? "px-6" : "px-4"}`}
              target="_blank"
              href={item.value}
            >
              {translateMenu(item.name)}
            </a>
          </li>
        );
      } else {
        return (
          <li className={cls} key={item.id}>
            <Link href={item.value} aria-current={state.ariaCurrent}>
              <div className={`w-full inline-block  ${isSub ? "px-8" : "px-4"}`}>
                {translateMenu(item.name)}
              </div>
            </Link>
          </li>
        );
      }
    },
    [translateMenu]
  );
  const renderLinks = useCallback(() => {
    const arr: any[] = [];
    const states = describeNavMenu(props.menus, asPath, "sidebar");
    props.menus.forEach((item, index) => {
      const state = states[index];
      arr.push(renderItem(item, state));
      if (item.children && item.children.length > 0) {
        item.children.forEach((i, childIndex) => {
          arr.push(
            renderItem(
              i,
              state.children?.[childIndex] ??
                describeNavItem(i, asPath, "sidebar"),
              true
            )
          );
        });
      }
    });
    return arr;
  }, [props, asPath, renderItem]);
  return (
    <>
      <div>
        <Menu
          id="nav-mobile"
          disableAutoFocus={true}
          customCrossIcon={false}
          customBurgerIcon={false}
          isOpen={props.isOpen}
          onStateChange={(state) => setIsOpen(state.isOpen)}
        >
          <ul
            onClick={() => setIsOpen(false)}
            className=" block text-sm text-gray-600 divide-y divide-dashed dark:text-dark "
          >
            {renderLinks()}
            {props.showRSS === "true" && (
              <li className="side-bar-item dark:border-dark-2">
                <a className="block px-4" href="/feed.xml">RSS</a>
              </li>
            )}
            {props.showAdminButton == "true" && (
              <li
                className="side-bar-item dark:border-dark-2 dark:hover:bg-dark-2"
                key={"rss-phone-nav-btn"}
              >
                <a
                  className="w-full inline-block px-4 "
                  target="_blank"
                  href={"/admin"}
                >
                  {t("admin")}
                </a>
              </li>
            )}
          </ul>
        </Menu>
      </div>
    </>
  );
}
