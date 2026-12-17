import Link from "next/link";
import { MenuItem } from "../../api/getAllData";
import { isExternalNavHref, describeNavItem, NavItemState, withNavCurrentClass } from "./active";
import { useLocale } from "../../utils/localeContext";

function LinkItemAtom(props: {
  item: MenuItem;
  state: NavItemState;
  variant: "underline" | "fill";
  children?: React.ReactNode;
  clsA?: string;
  cls?: string;
}) {
  const { item, state } = props;
  const { translateMenu } = useLocale();
  const displayName = translateMenu(item.name);
  const cls = withNavCurrentClass(
    props.cls
      ? props.cls
      : `nav-item transform hover:underline underline-offset-4 dark:border-nav-dark  dark:transition-all ua`,
    state.current,
    props.variant,
  );
  const clsA = `h-full flex items-center px-2 xl:px-4 `;
  const menuEvents = props.children ? {
    onKeyDown(event: React.KeyboardEvent<HTMLLIElement>) {
      const parent = event.currentTarget;
      if (event.key === "Escape") {
        parent.dataset.dismissed = "true";
        parent.querySelector("a")?.focus();
      } else if (event.key === "Tab") {
        delete parent.dataset.dismissed;
      }
    },
    onMouseEnter(event: React.MouseEvent<HTMLLIElement>) {
      delete event.currentTarget.dataset.dismissed;
    },
    onBlur(event: React.FocusEvent<HTMLLIElement>) {
      if (!event.currentTarget.contains(event.relatedTarget)) delete event.currentTarget.dataset.dismissed;
    },
  } : {};
  if (isExternalNavHref(item.value)) {
    return (
      <li key={item.id} className={cls} {...menuEvents}>
        <a
          className={props.clsA ? props.clsA : clsA}
          href={item.value}
          target="_blank"
          rel="noopener noreferrer"
        >
          {displayName}
        </a>
        {props?.children}
      </li>
    );
  } else {
    return (
      <li key={item.id} className={cls} {...menuEvents}>
        <Link prefetch={false} href={item.value} style={{ height: "100%" }} aria-current={state.ariaCurrent}>
          <div className={props.clsA ? props.clsA : clsA}>{displayName}</div>
        </Link>
        {props.children}
      </li>
    );
  }
}

function LinkItemWithChildren(props: { item: MenuItem; state: NavItemState }) {
  const { item, state } = props;
  return (
    <LinkItemAtom
      item={item}
      state={state}
      variant="underline"
      cls="nav-item nav-parent relative ua"
    >
      <ul className="nav-children card-shadow dark:card-shadow-dark dark:text-dark bg-white dark:bg-dark-1">
        {item.children?.map((child, index) => (
          <LinkItemAtom
            item={child}
            key={child.id}
            variant="fill"
            state={state.children?.[index] ?? describeNavItem(child, "", "fill")}
            cls="nav-child-item flex items-center"
            clsA="nav-child-link block w-full px-3 py-2"
          />
        ))}
      </ul>
    </LinkItemAtom>
  );
}

export default function (props: { item: MenuItem; currentPath: string }) {
  const { item, currentPath } = props;
  const state = describeNavItem(item, currentPath);
  if (!item.children?.length) {
    return <LinkItemAtom item={item} state={state} variant="underline" />;
  } else {
    return <LinkItemWithChildren item={item} state={state} />;
  }
}
