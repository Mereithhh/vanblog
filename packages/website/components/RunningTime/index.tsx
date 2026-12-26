import { useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import { useLocale } from "../../utils/localeContext";
import { formatRunningTime } from "../../utils/runningTime";

export default function (props: { since: string }) {
  const { t: tr, tf } = useLocale();
  const [t, setT] = useState("");
  const { current } = useRef<any>({ timer: null });
  useEffect(() => {
    const tick = () => {
      setT(formatRunningTime(props.since, dayjs(), tf));
    };
    tick();
    current.timer = setInterval(tick, 1000);
    return () => {
      clearInterval(current.timer);
    };
  }, [props.since, tf]);
  return (
    <p>
      <span>{tr("runningPrefix")}</span>
      <span>{t}</span>
    </p>
  );
}
