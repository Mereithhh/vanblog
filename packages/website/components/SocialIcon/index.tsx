import { useContext, useMemo, useState } from "react";
import { SocialItem } from "../../api/getAllData";
import { getIcon } from "../../utils/getIcon";
import { Popover, ArrowContainer } from "react-tiny-popover";
import { ThemeContext } from "../../utils/themeContext";
import ImageBox from "../ImageBox";
import {
  getSocialHref,
  getSocialLabel,
  isQrSocialType,
} from "../../utils/social";

export default function (props: { item: SocialItem }) {
  const { theme } = useContext(ThemeContext);

  const weChatUrl = useMemo(() => {
    if (props.item.type == "wechat") {
      if (theme.includes("dark") && props.item.dark && props.item.dark != "") {
        return props.item.dark;
      }
      return props.item.value;
    }
    return "";
  }, [theme, props]);
  const arrowColor = useMemo(() => {
    if (theme.includes("dark")) {
      return "#1b1c1f";
    } else {
      return "white";
    }
  }, [theme]);
  const [show, setShow] = useState(false);
  const iconSize = 18;
  const label = getSocialLabel(props.item);
  const icon = getIcon(props.item.type, iconSize, props.item.icon);
  const content = <><span aria-hidden="true">{icon}</span><span>{label}</span></>;
  if (isQrSocialType(props.item.type)) {
    return (
      <Popover
        isOpen={show}
        onClickOutside={() => {
          setShow(false);
        }}
        positions={["top", "left"]}
        content={({ position, childRect, popoverRect }) => {
          return (
            <ArrowContainer // if you'd like an arrow, you can import the ArrowContainer!
              position={position}
              childRect={childRect}
              popoverRect={popoverRect}
              arrowColor={arrowColor}
              arrowSize={10}
              arrowStyle={{ opacity: 0.7 }}
              className=" "
              arrowClassName="popover-arrow "
            >
              <div
                className="card-shadow bg-white dark:bg-dark-2 dark:card-shadow-dark rounded-xl overflow-hidden p-2"
              >
                <ImageBox
                  alt="logo wechat qrcode"
                  src={weChatUrl}
                  width={200}
                  height={280}
                  className={"rounded-lg overflow-hidden"}
                  lazyLoad={true}
                />
              </div>
            </ArrowContainer>
          );
        }}
      >
        <button type="button" aria-expanded={show} onBlur={(event) => { if (event.relatedTarget) setShow(false); }} onClick={() => setShow(!show)}
          onKeyDown={event => { if (event.key === "Escape") setShow(false); }}>
          {content}
        </button>
      </Popover>
    );
  }
  return (
    <a href={getSocialHref(props.item)} rel="noopener noreferrer"
      target={props.item.type === "email" ? undefined : "_blank"}>
      {content}
    </a>
  );
}
