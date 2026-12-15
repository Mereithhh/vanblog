// Decorative, deterministic artwork for entries without photography.
export function CoverArt({ variant, seed }: {
  variant: "orbit" | "coast" | "north" | "tide" | "tiles";
  seed: number;
}) {
  if (variant === "coast") return (
    <svg viewBox="0 0 300 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="studio-coast">
      <rect width="300" height="112" fill="var(--sky)" />
      <circle cx="212" cy="42" r="21" fill="var(--sun)" />
      <path fill="var(--mist)" d="M0 41Q36 23 74 42T155 54Q177 44 195 53T246 51Q272 39 300 46V112H0Z" />
      <path fill="var(--cape)" d="M0 36Q31 37 69 56T162 74Q190 69 233 60T300 26V112H0Z" />
      <path fill="var(--water)" d="M0 67H300V112H0Z" />
      <path stroke="var(--sun)" strokeWidth="1.5" strokeLinecap="round" d="M192 70h33m-18 4h26m-36 4h21m-12 5h20m-24 5h9" />
      <path fill="var(--shore)" d="M0 53Q18 51 43 65T104 82L50 86Q108 88 153 107Q210 92 245 91L222 86Q260 84 300 59V112H0Z" />
      <path stroke="var(--shore)" strokeWidth="1.6" strokeLinecap="round" fill="none" d="M63 24q6-1 9 4 2-6 8-7m10 11q4-1 7 2 1-4 6-5m-3-13q3-1 5 2 1-3 4-4" />
    </svg>
  );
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
