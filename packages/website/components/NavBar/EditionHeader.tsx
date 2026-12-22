import { ProfileImage } from "../ImageBox/ResilientImage";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { motionHeader, motionHeaders, type ThemeLayoutBlueprint } from "../../utils/getLayoutProps";
import { CoverArt } from "../ThemeLayouts/CoverArt";

const variants = [
  "classic",
  "studio",
  "folio",
  "line",
  "tide",
  "poster",
  "workshop",
  "sidebar",
  "glass",
  "terminal",
  "glacier",
  "academic",
  "gallery",
  ...motionHeaders,
] as const;
export type HeaderVariant = (typeof variants)[number];

export function resolveHeader(layout?: ThemeLayoutBlueprint): HeaderVariant {
  if (layout?.shell === "gallery") return "gallery";
  if (layout?.shell === "motion") return motionHeader(layout.header);
  if (variants.includes(layout?.header as HeaderVariant)) return layout!.header as HeaderVariant;
  // Packages exported before headers were configurable keep their original navigation.
  return layout?.shell === "academic" ? "academic" : "classic";
}

export function isStudioFeed(layout?: ThemeLayoutBlueprint) {
  return layout?.shell === "studio" && layout.header === "studio" && layout.authorSidebar === true;
}

interface HeaderProps {
  variant: Exclude<HeaderVariant, "classic">;
  layout?: ThemeLayoutBlueprint;
  home?: boolean;
  name: string;
  description?: string;
  logo?: string;
  menuButton: ReactNode;
  menu: ReactNode;
  actions: ReactNode;
  topics: ReactNode;
}

function Mark({ variant }: Pick<HeaderProps, "variant">) {
  const symbols: Partial<Record<HeaderVariant, ReactNode>> = {
    studio: (
      <>
        <path d="M1 4H11L18 20.3333 13 32Z" fill="#3465ef" />
        <path d="M14.5 4H23.5L19 14.5ZM27 4H35L23 32H15Z" fill="currentColor" />
      </>
    ),
    gallery: (
      <g fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="18" cy="18" r="15" />
        {[0, 60, 120, 180, 240, 300].map(angle =>
          <path key={angle} transform={`rotate(${angle} 18 18)`} d="M14.5 12H31" />)}
      </g>
    ),
    harbor: <path fill="currentColor" d="M19 1 4 23h15zm3 5v17h10zM1 25h34l-7 8H8z" />,
    arc: <path fill="none" stroke="currentColor" strokeWidth="3" d="M10 6h16v24H10zM6 10l-4 1 3 17m25-18 4 1-3 17M14 24h8" />,
    vinyl: <><circle fill="currentColor" cx="18" cy="18" r="16"/><circle stroke="#ffc764" strokeWidth="6" cx="18" cy="18" r="5"/></>,
    orbit: <g fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="18" r="11"/><ellipse cx="18" cy="18" rx="19" ry="6" transform="rotate(-35 18 18)"/></g>,
    metro: <path fill="currentColor" fillRule="evenodd" d="M5 3h26v24H5zM9 9v9h8V9zm11 0v9h7V9zM4 29h28v4H4z" />,
    letters: <path fill="none" stroke="currentColor" strokeWidth="2.5" d="M2 7h32v22H2zM2 7l16 14L34 7"/>,
    academic: (
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M2 6q8-2 16 4 8-6 16-4v21q-8-2-16 4-8-6-16-4zM18 10v21M6 12l8 2m-8 3 8 2m-8 3 8 2m8-10 8-2m-8 7 8-2m-8 7 8-2" />
      </g>
    ),
    workshop: (
      <>
        <circle cx="9" cy="9" r="8" fill="#ff7132" />
        <path fill="#17855f" d="M19 1h16v16H19z" />
        <path fill="#5653dc" d="M1 35a16 16 0 0 1 16-16v16Z" />
        <path fill="#e4ad1c" d="m19 35 8-16 8 16z" />
      </>
    ),
    sidebar: (
      <path fill="none" stroke="currentColor" strokeWidth="2" d="M3 3h30v30H3zM10 26V10l16 16V10" />
    ),
  };
  const symbol = symbols[variant];
  return symbol ? (
    <svg className="edition-mark" viewBox="0 0 36 36" aria-hidden="true">
      {symbol}
    </svg>
  ) : null;
}

export function EditionHeader(props: HeaderProps) {
  const { variant, home, name, description, logo, menuButton, actions, topics, layout } = props;
  const large = home && variant !== "studio" && variant !== "academic";
  const feed = isStudioFeed(layout);
  const Heading = large || (home && feed) ? "h1" : "div";
  const identity = (
    <div className="edition-identity">
      <Heading>
        <Link prefetch={false} className="edition-brand" href="/">
          {logo ? <ProfileImage name={name} size={30} src={logo} /> : <Mark variant={variant} />}
          <span className={home && variant === "studio" && !feed ? "sr-only md:not-sr-only" : undefined}>
            {name}
          </span>
        </Link>
      </Heading>
      {large && description && <p>{description}</p>}
    </div>
  );
  const nav = <nav className="edition-links">{props.menu}</nav>;
  const tools = (
    <div className="edition-tools">
      {menuButton}
      {actions}
    </div>
  );
  const landscape = variant === "tide" || variant === "glass" || variant === "glacier";
  const art = landscape && (
    <div className="edition-landscape">
      <CoverArt variant={variant === "tide" ? "tide" : "north"} seed={0} />
    </div>
  );
  const body = () => {
    switch (variant) {
      case "folio":
        return (
          <>
            <div className="edition-imprint">{tools}</div>
            {identity}
            <div className="edition-rule">{nav}</div>
          </>
        );
      case "line":
        return (
          <>
            <div className="edition-row">
              {identity}
              {tools}
            </div>
            {nav}
          </>
        );
      case "terminal":
        return (
          <>
            <div className="edition-window">
              <i aria-hidden="true" />
              {tools}
            </div>
            <div className="edition-prompt">
              <code aria-hidden="true">~/</code>
              {identity}
            </div>
            {nav}
          </>
        );
      case "poster":
        return (
          <>
            <div className="edition-block">
              {identity}
              {tools}
            </div>
            {nav}
          </>
        );
      case "workshop":
        return (
          <>
            {identity}
            <div className="edition-tray">
              {nav}
              {tools}
            </div>
          </>
        );
      case "sidebar":
        return (
          <>
            {identity}
            {nav}
            {tools}
          </>
        );
      case "tide":
        return (
          <>
            {art}
            <div className="edition-deck">
              {identity}
              {tools}
            </div>
            {nav}
          </>
        );
      case "glass":
        return (
          <>
            {art}
            <div className="edition-capsule">
              {nav}
              {tools}
            </div>
            {identity}
          </>
        );
      case "glacier":
        return (
          <>
            <div className="edition-panorama">
              {art}
              {identity}
            </div>
            <div className="edition-row">
              {nav}
              {tools}
            </div>
          </>
        );
      case "academic":
        return (
          <>
            <div className="edition-institution">
              {identity}
              {tools}
            </div>
            {nav}
          </>
        );
      case "gallery":
      case "harbor":
      case "arc":
      case "vinyl":
      case "orbit":
      case "metro":
      case "letters":
      case "studio":
        return (
          <div className="edition-row">
            {identity}
            {nav}
            {tools}
          </div>
        );
    }
  };
  return (
    <header
      id="nav"
      data-header={variant}
      data-motion={layout?.shell === "motion" || undefined}
      data-studio-feed={feed || undefined}
      className="edition"
      data-home={home || undefined}
      style={
        {
          "--edition-sky": layout?.heroGradient,
          "--edition-night": layout?.heroDarkGradient || layout?.heroGradient,
          "--edition-rail": layout?.railBg,
        } as CSSProperties
      }
    >
      <div className="edition-inner">{body()}</div>
      {topics && <div className="edition-topics">{topics}</div>}
    </header>
  );
}
