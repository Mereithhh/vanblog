import dynamic from "next/dynamic";
const Core = dynamic(() => import("./core"));

export default function (props: {
  enable: "true" | "false";
  visible: boolean;
  path?: string;
}) {
  if (!props.enable || props.enable == "false") {
    return null;
  } else {
    return <Core key={props.path} {...props} />;
  }
}
