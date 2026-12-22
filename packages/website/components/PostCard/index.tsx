import Link from "next/link";
import { useMemo, useState } from "react";
import type { CountValue } from "../../utils/countPlaceholder";
import AlertCard from "../AlertCard";
import ArticleCover from "../ArticleCover";
import CopyRight from "../CopyRight";
import Reward from "../Reward";
import TopPinIcon from "../TopPinIcon";
import UnLockCard from "../UnLockCard";
import WaLine from "../WaLine";
import ShareBar from "../ShareBar";
import { PostBottom } from "./bottom";
import { SubTitle, Title } from "./title";
import { getTarget } from "../Link/tools";
import TocDrawer from "../TocDrawer";
import StaticMarkdown from "../Markdown";
import type { ReaderHtml, Reading } from "../Markdown/compile";
import { useLocale } from "../../utils/localeContext";

export default function (props: {
  id: number | string;
  articleId?: number;
  title: string;
  titleAnchor?: string;
  updatedAt: Date;
  createdAt: Date;
  catelog: string;
  html?: ReaderHtml;
  toc?: Reading["toc"];
  onUnlock?: (content: string) => Promise<void>;
  type: "overview" | "article" | "about";
  pay?: string[];
  payDark?: string[];
  author?: string;
  authorUrl?:string;
  tags?: string[];
  next?: { id: number; title: string; pathname?: string };
  pre?: { id: number; title: string; pathname?: string };
  showViewCount?: "true" | "false";
  enableComment: "true" | "false";
  top: number;
  private: boolean;
  showDonateInAbout?: boolean;
  hideDonate?: boolean;
  hideCopyRight?: boolean;
  openArticleLinksInNewWindow: boolean;
  copyrightAggreement: string;
  customCopyRight: string | null;
  showExpirationReminder: boolean;
  expirationDays?: number;
  showEditButton: boolean;
  cover?: string | null;
}) {
  const { t } = useLocale();
  const [commentCount, setCommentCount] = useState<CountValue>(null);
  const lock = props.type === "article" && props.private && props.html == null;
  const showDonate = useMemo(() => {
    if (lock) {
      return false;
    }
    if (props.hideDonate) {
      return false;
    }
    if (!props.pay || props.pay.length <= 0) {
      return false;
    }
    if (props.type == "article") {
      return true;
    }
    if (props.type == "about" && props.showDonateInAbout) {
      return true;
    }
    return false;
  }, [props, lock]);

  return (
    <div className="post-card-wrapper" data-post-type={props.type}>
      <div
        style={{ position: "relative" }}
        id={props.type === "overview" ? undefined : "post-card"}
        className="overflow-hidden post-card bg-white card-shadow py-4 px-1 sm:px-3 md:py-6 md:px-5 dark:bg-dark  dark:nav-shadow-dark"
      >
        {props.type == "article" && !lock && (
          <ArticleCover src={props.cover} alt={props.title} />
        )}
        {props.top != 0 && <TopPinIcon></TopPinIcon>}
        <Title
          articleId={props.articleId}
          type={props.type}
          id={props.id}
          title={props.title}
          titleAnchor={props.titleAnchor}
          openArticleLinksInNewWindow={props.openArticleLinksInNewWindow}
          showEditButton={props.showEditButton}
        />

        <SubTitle author={props.author} authorUrl={props.authorUrl}
          openArticleLinksInNewWindow={props.openArticleLinksInNewWindow}
          type={props.type}
          id={props.id}
          updatedAt={props.updatedAt}
          createdAt={props.createdAt}
          catelog={props.catelog}
          showViewCount={props.showViewCount}
          enableComment={props.enableComment}
          commentCount={commentCount}
        />
        <div className="post-content text-sm md:text-base text-gray-600 dark:text-slate-300 mt-4 mx-2">
          {props.type == "article" && (
            <AlertCard
              showExpirationReminder={props.showExpirationReminder}
              expirationDays={props.expirationDays}
              updatedAt={props.updatedAt}
              createdAt={props.createdAt}
            ></AlertCard>
          )}
          {lock ? (
            <UnLockCard onUnlock={props.onUnlock} id={props.id} />
          ) : (
            <>
              {props.type === "overview" && props.private && <p>{t("privatePost")}</p>}
              {props.toc?.length > 0 && <TocDrawer items={props.toc} />}
              {props.html != null && <StaticMarkdown html={props.html} />}
            </>
          )}
        </div>

        {props.type == "overview" && (
          <div className="w-full flex justify-center mt-4 ">
            <Link
              href={`/post/${props.id}`}
              target={getTarget(props.openArticleLinksInNewWindow)}
            >
              <div className=" dark:bg-dark dark:hover:bg-dark-light dark:hover:text-dark-r dark:border-dark dark:text-dark hover:bg-gray-800 hover:text-gray-50 border-2 border-gray-800 text-sm md:text-base text-gray-700 px-2 py-1 transition-all rounded">
                {t("readMore")}
              </div>
            </Link>
          </div>
        )}
        {showDonate && props.pay && (
          <Reward
            aliPay={(props?.pay as any)[0]}
            weChatPay={(props?.pay as any)[1]}
            aliPayDark={(props?.payDark || ["", ""])[0]}
            weChatPayDark={(props?.payDark || ["", ""])[1]}
            author={props.author as any}
            id={props.id}
          ></Reward>
        )}
        {props.type == "article" && !lock && !props?.hideCopyRight && (
          <CopyRight
            customCopyRight={props.customCopyRight}
            author={props.author as any}
            id={props.id}
            showDonate={showDonate}
            copyrightAggreement={props.copyrightAggreement}
          ></CopyRight>
        )}

        {props.type == "article" && !lock && (
          <ShareBar key={props.id} title={props.title} />
        )}
        <PostBottom
          type={props.type}
          lock={lock}
          tags={props.tags}
          next={props.next}
          pre={props.pre}
          openArticleLinksInNewWindow={props.openArticleLinksInNewWindow}
        />
        <div
          style={{
            height: props.type == "about" && !showDonate ? "16px" : "0",
          }}
        ></div>
      </div>
      {props.type != "overview" && (
        <WaLine enable={props.enableComment} visible={true}
          onCount={setCommentCount}
          path={props.type === "article" ? `/post/${encodeURIComponent(props.id)}` : undefined} />
      )}
    </div>
  );
}
