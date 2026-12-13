// Decorative, deterministic artwork for entries without photography.
export function CoverArt({ variant, seed }: {
  variant: "orbit" | "north" | "tide" | "tiles";
  seed: number;
}) {
  const colors = ["#3954bf", "#016b63", "#9a452f", "#584596"];
  return (
    <svg viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {variant === "orbit" && <>
        <rect width="600" height="360" fill="#142e73" />
        <circle cx="402" cy="146" r="151" fill="#376efa" />
        <circle cx="402" cy="146" r="91" fill="#ffdd9f" />
        {Array.from({ length: 36 }, (_, i) =>
          <ellipse key={i} cx="204" cy="314" rx={196 + i * 6} ry={54 + i * 5}
            transform={`rotate(${-27 + i * .48} 204 314)`} fill="none" stroke="#e7f4ff" strokeWidth="1.15" />
        )}
      </>}
      {variant === "north" && <>
        <rect width="600" height="360" fill="#afc6d5" />
        <circle cx="425" cy="116" r="65" fill="#ffefd3" />
        <path d="M0 238 176 64 329 200 395 163 600 252V360H0" fill="#e9f1f4" />
        <path d="M0 238 176 64 110 202 216 150 417 322 600 272V360H0" fill="#7291ab" />
        <path d="M0 329 231 213 323 249 530 116 600 169V360H0" fill="#426378" />
        <path d="M0 276 Q294 383 600 221V360H0" fill="#203948" />
      </>}
      {variant === "tide" && <>
        <circle cx="453" cy="108" r="48" fill="#ffeecc" />
        {Array.from({ length: 22 }, (_, i) =>
          <path key={i} d={`M-10 ${145+i*9} Q135 ${54+i*17} 320 ${203+i*6} T620 ${162+i*9} V400H-10Z`}
            fill="#0b2646" stroke="#78d4ec" strokeOpacity={.22 + i / 42} />
        )}
      </>}
      {variant === "tiles" && <>
        <rect width="600" height="360" fill={colors[seed % colors.length]} />
        <g transform={`rotate(${seed % 2 ? 180 : 0} 300 180)`}>
          <path fill="#ffbf6b" d="M0 360A300 300 0 0 1 300 60V360Z" />
          <path fill="#ffeeda" d="M300 60A300 300 0 0 0 600 360V60Z" />
          <circle cx="450" cy="180" r="60" fill="#23212a" />
        </g>
      </>}
    </svg>
  );
}
