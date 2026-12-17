import Link from "next/link";
import { useContext } from "react";
import { useStickySidebar } from "../../utils/useStickySidebar";
import { CoverArt } from "../ThemeLayouts/CoverArt";
import { SocialItem } from "../../api/getAllData";
import SocialCard from "../SocialCard";
import { ThemeContext } from "../../utils/themeContext";
import { ProfileImage } from "../ImageBox/ResilientImage";
import { useLocale } from "../../utils/localeContext";
export interface AuthorCardProps {
  author: string;
  themeId?: string;
  desc: string;
  logo: string;
  logoDark: string;
  siteLogo?: string;
  postNum: number;
  catelogNum: number;
  tagNum: number;
  enableComment?: "true" | "false";
  socials: SocialItem[];
  showSubMenu: "true" | "false";
  showRSS: "true" | "false";
}

const covers = {
  "vanblog-v2": "coast",
  "nordic-calm": "north",
  "atelier-bento": "tiles",
  "swiss-brutalist": "tiles",
} as const;

export default function AuthorCard(props: { option: AuthorCardProps; studio?: boolean; children?: React.ReactNode }) {
  const { theme } = useContext(ThemeContext);
  const { t } = useLocale();
  const { author, desc, logoDark, logo, siteLogo, themeId, showSubMenu } = props.option;
  const logoUrl = (theme.includes("dark") && logoDark) || logo;
  const cover = props.studio ? "coast" : covers[themeId as keyof typeof covers];
  useStickySidebar("author-card", showSubMenu);
  const stats = [
    ["/timeline", props.option.postNum, t("posts")],
    ["/category", props.option.catelogNum, t("categories")],
    ["/tag", props.option.tagNum, t("tags")],
  ] as const;

  return (
    <aside id="author-card" className="sticky">
      <div className="author-panel bg-white card-shadow dark:bg-dark dark:card-shadow-dark">
        {cover && <div className="author-art"><CoverArt variant={cover} seed={0} /></div>}
        <div className="author-intro">
          <ProfileImage loading="lazy" name={author} size={props.studio ? 80 : 68} className="author-avatar" rounded
            src={logoUrl} fallbackSrc={logoUrl === logoDark && logo ? logo : siteLogo} zoom />
          <strong>{author}</strong>
          {desc && <p>{desc}</p>}
        </div>
        <div className="author-stats">
          {stats.map(([href, value, label]) => (
            <Link prefetch={false} key={href} href={href}><b>{value}</b>{label}</Link>
          ))}
        </div>
        <SocialCard socials={props.option.socials} />
        {props.children}
      </div>
    </aside>
  );
}
