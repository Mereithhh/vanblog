import { useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import { useLocale } from "../../utils/localeContext";
export default function (props: { since: string }) {
  const { t: tr, tf } = useLocale();
  const [t, setT] = useState("");
  const { current } = useRef<any>({ timer: null });
  const since = dayjs(props.since);
  useEffect(() => {
    const tick = () => {
      const now = dayjs();
      const days = now.diff(since, "days");
      const hours = now.diff(since, "hours") - days * 24;
      const mins = now.diff(since, "minutes") - days * 24 * 60 - hours * 60;
      const secs =
        now.diff(since, "seconds") -
        days * 24 * 60 * 60 -
        hours * 60 * 60 -
        mins * 60;
      setT(tf("runningFormat", { days, hours, mins, secs }));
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
