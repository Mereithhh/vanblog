import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode } from "react";
import { useLocale } from "../../utils/localeContext";
import mediumZoom from "medium-zoom";

interface Props extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  fallback: ReactNode;
  zoom?: boolean;
}

// The browser can finish a failed request before React attaches its error handler.
export function ResilientImage({ src, fallbackSrc, fallback, zoom, ...attrs }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const current = [src, fallbackSrc].find((url) => url && !failed.includes(url));
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = ref.current;
    if (!image || !current) return;
    if (image.complete && !image.naturalWidth) {
      setFailed((prev) => [...prev, current]);
      return;
    }
    if (zoom) {
      const instance = mediumZoom(image);
      const keydown = (event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          void instance.toggle({ target: image });
        }
      };
      const trapTab = (event: KeyboardEvent) => {
        if (event.key === "Tab") event.preventDefault();
      };
      instance.on("open", () => {
        image.focus({ preventScroll: true });
        document.addEventListener("keydown", trapTab);
      });
      instance.on("closed", () => {
        document.removeEventListener("keydown", trapTab);
        image.focus({ preventScroll: true });
      });
      image.addEventListener("keydown", keydown);
      return () => {
        image.removeEventListener("keydown", keydown);
        document.removeEventListener("keydown", trapTab);
        instance.detach();
      };
    }
  }, [current, zoom]);
  if (!current) return <>{fallback}</>;
  return (
    <img
      key={current}
      {...attrs}
      {...(zoom ? { role: "button", tabIndex: 0 } : {})}
      ref={ref}
      src={current}
      onError={() => setFailed((prev) => [...prev, current])}
    />
  );
}

export function ProfileImage({
  name,
  size,
  className,
  rounded,
  ...props
}: Omit<Props, "fallback"> & {
  name: string;
  size: number;
  rounded?: boolean;
}) {
  const { t } = useLocale();
  // The full-width V needs extra space only when cropped to a circle.
  const avatar = (url?: string) => rounded && url === "/logo.svg" ? "/logo.svg#avatar" : url;
  const letter = Array.from((name || "").trim())[0]?.toUpperCase() || "•";
  const fallback = (
    <span
      className={`profile-initial ${className || ""}`}
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {letter}
    </span>
  );
  return (
    <ResilientImage
      alt={props.zoom ? t("zoomImage") + " · " + name : ""}
      decoding="async"
      {...{ fetchpriority: "low" }}
      width={size}
      height={size}
      className={className}
      {...props}
      src={avatar(props.src)}
      fallbackSrc={avatar(props.fallbackSrc)}
      fallback={fallback}
    />
  );
}
