import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode } from "react";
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
      return () => {
        instance.detach();
      };
    }
  }, [current, zoom]);
  if (!current) return <>{fallback}</>;
  return (
    <img
      key={current}
      {...attrs}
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
  ...props
}: Omit<Props, "fallback"> & {
  name: string;
  size: number;
}) {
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
      alt=""
      width={size}
      height={size}
      className={className}
      {...props}
      fallback={fallback}
    />
  );
}
