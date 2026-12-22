import dynamic from "next/dynamic";
import type { CountValue } from "../../utils/countPlaceholder";
const Core = dynamic(() => import("./core"));

export default function (props: {
  enable: "true" | "false";
  visible: boolean;
  path?: string;
  onCount?: (count: CountValue) => void;
}) {
  if (!props.enable || props.enable == "false") {
    return null;
  } else {
    return <Core key={props.path} {...props} />;
  }
}
