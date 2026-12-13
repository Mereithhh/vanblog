import Link from "next/link";
import { MenuItem } from "../../api/getAllData";
import { describeNavItem, NavItemState, withNavCurrentClass } from "./active";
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
      : `nav-item transform hover:scale-110 dark:border-nav-dark  dark:transition-all ua`,
    state.current,
    props.variant,
  );
  const clsA = `h-full flex items-center px-2 xl:px-4 `;
  if (item.value.includes("http")) {
    return (
      <li key={item.id} className={cls}>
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
      <li key={item.id} className={cls}>
        <Link href={item.value} style={{ height: "100%" }} aria-current={state.ariaCurrent}>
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
            cls="flex items-center hover:bg-gray-100 dark:hover:bg-dark-2"
            clsA="block w-full px-4 py-2"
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
