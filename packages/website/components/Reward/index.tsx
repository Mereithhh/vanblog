import { useContext, useState, useId } from "react";
import { ThemeContext } from "../../utils/themeContext";
import { useLocale } from "../../utils/localeContext";

export default function (props: {
  aliPay: string;
  weChatPay: string;
  aliPayDark: string;
  weChatPayDark: string;
  author: string;
  id: number | string;
}) {
  const [show, setShow] = useState(false);
  const { theme } = useContext(ThemeContext);
  const { t } = useLocale();

  const panelId = useId();
  const dark = theme.includes("dark");
  const methods = [
    { name: "ali pay", src: (dark && props.aliPayDark) || props.aliPay },
    { name: "wechat pay", src: (dark && props.weChatPayDark) || props.weChatPay },
  ].filter(({ src }) => src?.trim());

  if (!methods.length) return null;
  return (
    <div className="mt-8">
      <p className="text-center text-sm md:text-base mb-2 dark:text-dark">{t("donatePrompt")}</p>
      <div className="flex justify-center mb-6">
        <button type="button" aria-expanded={show} aria-controls={panelId}
          onClick={() => setShow(!show)}
          className="text-sm md:text-base text-white bg-red-600 rounded px-4 hover:bg-red-700 py-1">
          {t("donateBtn")}
        </button>
      </div>
      <div id={panelId} hidden={!show}>
        <div className="flex flex-wrap justify-center gap-4 mb-4">
          {show && methods.map(({ name, src }) => (
            <img key={name} alt={name} src={src} width={180} height={250} />
          ))}
        </div>
      </div>
    </div>
  );
}
