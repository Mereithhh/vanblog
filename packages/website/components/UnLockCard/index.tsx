import { useState } from "react";
import { getArticleByIdOrPathnameWithPassword } from "../../api/getArticles";
import toast from "react-hot-toast";
import Loading from "../Loading";
import { LOCKED_ARTICLE_PROMPT } from "./copy";
import { useLocale } from "../../utils/localeContext";

export default function (props: {
  id: number | string;
  setLock: (l: boolean) => void;
  setContent: (s: string) => void;
}) {
  const { t, locale } = useLocale();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);

  const onSuccess = (message: string) => {
    toast.success(message, {
      className: "toast",
    });
  };
  const onError = (message: string) => {
    toast.error(message, {
      className: "toast",
    });
  };
  const fetchArticle = async () => {
    try {
      const res = await getArticleByIdOrPathnameWithPassword(props.id, value);
      if (!res) {
        onError(t("passwordWrong"));
        return false;
      }
      return res;
    } catch (err) {
      onError(t("passwordWrong"));
      return false;
    }
  };
  const handleClick = async () => {
    if (value == "") {
      onError(t("inputRequired"));
      return;
    }
    setLoading(true);
    try {
      const article = await fetchArticle();
      if (article) {
        setLoading(false);
        onSuccess(locale === "zh-CN" ? "解锁成功！" : t("unlockSuccess"));
        props.setContent(article.content);
        props.setLock(false);
      } else {
        setLoading(false);
      }
    } catch (err) {
      onError(t("unlockFailed"));
      setLoading(false);
    }
  };
  return (
    <>
      <Loading loading={loading}>
        <div className="mb-2">
          <p className="mb-2 text-gray-600 dark:text-dark ">
            {locale === "zh-CN" ? LOCKED_ARTICLE_PROMPT : t("lockedPrompt")}
          </p>
          <form className="flex items-center" onSubmit={(event) => { event.preventDefault(); void handleClick(); }}>
            <div className=" bg-gray-100 rounded-md dark:bg-dark-2 overflow-hidden flex-grow">
              <input
                type="password"
                aria-label={t("passwordPlaceholder")}
                value={value}
                onChange={(ev) => {
                  setValue(ev.currentTarget.value);
                }}
                placeholder={t("passwordPlaceholder")}
                className="ml-2 w-full text-base dark:text-dark "
                style={{
                  height: 32,
                  appearance: "none",
                  border: "none",
                  outline: "medium",
                  backgroundColor: "inherit",
                }}
              ></input>
            </div>
            <button
              type="submit"
              className="flex-grow-0 text-gray-500 dark:text-dark ml-2 rounded-md dark:bg-dark-2 bg-gray-200 transition-all hover:text-lg  w-20 h-8"
            >
              {t("confirm")}
            </button>
          </form>
        </div>
      </Loading>
    </>
  );
}
