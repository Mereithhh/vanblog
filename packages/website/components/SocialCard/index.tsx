import { SocialItem } from "../../api/getAllData";
import SocialIcon from "../SocialIcon";
import { pairSocialRows, visibleSocials } from "../../utils/social";

export default function SocialCard(props: { socials: SocialItem[] }) {
  const rows = pairSocialRows(visibleSocials(props.socials));
  if (!rows.length) return null;
  return (
    <div className="author-social">
      {rows.map((row, i) => (
        <div key={i}>
          {row.map((item, j) => <SocialIcon item={item} key={j} />)}
        </div>
      ))}
    </div>
  );
}
