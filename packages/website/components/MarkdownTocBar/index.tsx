import Core from "./core";
import type { NavItem } from "./tools";

export default function (props: {
  items: NavItem[];
  headingOffset?: number;
  mobile?: boolean;
  onClose?: () => void;
  onNavigate?: (item: NavItem) => void;
}) {
  return (
    <Core
      items={props.items}
      mobile={props.mobile}
      onClose={props.onClose}
      headingOffset={props.headingOffset || 0}
      onNavigate={props.onNavigate}
    />
  );
}
