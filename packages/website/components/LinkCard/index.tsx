import { LinkItem } from "../../api/getAllData";
import { ProfileImage } from "../ImageBox/ResilientImage";

export default function (props: { link: LinkItem }) {
  return (
    <div>
      <a
        href={props.link.url}
        target="_blank"
        rel="referrer"
        style={{ overflow: "hidden" }}
        className="flex p-3 sm:p-4 dark:bg-dark-2 card-shadow dark:card-shadow-dark transition  sm:hover:-translate-y-2 hover:-translate-y-1 duration-300 "
      >
        <div className="mr-2 flex-shrink-0 sm:mr-4 flex  items-center justify-center">
          <ProfileImage
            size={40}
            src={props.link.logo}
            name={props.link.name}
            loading="lazy"
            className="rounded-full object-cover dark:filter-dark"
          />
        </div>
        <div className="flex flex-col flex-grow-0 overflow-hidden">
          <p
            title={props.link.name}
            className="text-sm sm:text-lg font-normal mb-1 dark:text-dark"
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {props.link.name}
          </p>
          <p
            title={props.link.desc}
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            className="text-xs sm:text-sm font-normal text-gray-600 dark:text-dark"
          >
            {props.link.desc}
          </p>
        </div>
      </a>
    </div>
  );
}
