// Original, deterministic SVGs keep the first frame intact during server rendering.
export function Harbor() {
  return <svg viewBox="0 0 960 278" className="paper-bay" aria-hidden="true">
    <defs>
      <linearGradient id="paper-sky" x2="0" y2="1"><stop stopColor="var(--sky)" /><stop offset="1" stopColor="var(--horizon)" /></linearGradient>
      <pattern id="foam" width="120" height="27" patternUnits="userSpaceOnUse">
        <path stroke="#f8f2d9" strokeWidth="2" opacity=".65" d="M6 12h18m6 0h4m64 12h16M58 6h35" />
      </pattern>
    </defs>
    <rect width="960" height="278" fill="url(#paper-sky)" />
    <circle cx="610" cy="104" r="67" fill="var(--sun)" />
    <g fill="#fffbe7" opacity=".78" className="bay-cloud">
      <path d="M82 67h223q-5-13-47-14-16-34-62-13-37-10-51 15-41-1-63 12M480 48h117q-4-8-32-10-19-26-51 0-24-1-34 10M752 92h158q-14-8-44-9-23-23-50-5-40-3-64 14"/>
    </g>
    <path fill="#6b9a9d" d="M0 94 80 83 142 108 223 100 352 146 424 143 498 161 585 147 655 149 802 101 960 44V212H0Z"/>
    <path fill="#33747e" d="M0 102 128 127 160 153 235 135 390 181H0ZM474 181l128-18 97-23 65 6 110-47 86 3v79Z"/>
    <path fill="var(--sea)" d="M0 177h960v101H0z"/>
    <path fill="url(#foam)" d="M0 179h960v99H0z" />
    <g fill="none" stroke="#ffdfac" strokeWidth="4">
      <path d="M592 183h42m-62 10h39m-6 12h42m-58 14h28m11 2h24m-66 12h15m8 8h29" />
    </g>
    <g className="bay-gulls" stroke="#163b48" strokeWidth="3" fill="none" strokeLinecap="round">
      <path d="M359 69q14-4 21 5 5-14 23-16m15 23q9 0 13 6 3-9 16-10m-124 22q8-3 12 2 3-8 12-8"/>
    </g>
    <g transform="translate(825,41)">
      <path className="beacon" fill="#fffbc2" opacity=".45" d="M0 13-269-24v67Z" />
      <path fill="#faf1d9" d="M-21 120-9 21H9l12 99z"/>
      <path fill="#d44f36" d="M-15 76h30l-3-28h-24Zm-4 31h38l1 12h-40zM-12 6 0-5 12 6Z"/>
      <path stroke="#1c4050" strokeWidth="3" fill="#ffe4a5" d="M-8 6H8v15H-8zM-15 21h30M0-5v-8M0 33v9M0 83v11"/>
    </g>
    <path fill="#154c59" d="M667 190l52-20 30 1 27-24 73-1 44-37 67-9v92ZM0 62l42 12 70 69 62 12 60 43H0Z"/>
    <g className="bay-boat">
      <g className="bay-bob">
        <path d="M76 216h82l-16 13H89z" fill="#222f42"/>
        <path d="M118 153v62" stroke="#262f3b" strokeWidth="2"/>
        <path d="M114 158 84 211h30Z" fill="#fffbe5"/><path d="M122 162v49h32Z" fill="#ec653e"/>
        <path d="M67 231h92" stroke="#fff9d7" strokeWidth="2"/>
      </g>
    </g>
    <path fill="#103745" d="M0 168 73 200l28 39 43 1 81 38H0ZM767 278l46-27 43-4 21-26 83-21v78Z"/>
  </svg>;
}

export function Train() {
  return <svg viewBox="0 0 480 106" preserveAspectRatio="none" className="pixel-city" shapeRendering="crispEdges" aria-hidden="true">
    <defs>
      <linearGradient id="city-sky" x2="0" y2="1">
        <stop stopColor="var(--dusk)" /><stop stopColor="#ee8ca2" offset=".52"/><stop stopColor="#ffcb8f" offset=".79"/>
      </linearGradient>
      <pattern id="windows" width="11" height="9" patternUnits="userSpaceOnUse">
        <path fill="#feb77d" d="M2 2h2v3H2zm5 0h2v3H7z" /><path fill="#9d85ba" d="M2 7h2v1H2z" />
      </pattern>
    </defs>
    <rect width="480" height="106" fill="url(#city-sky)" />
    <path fill="#ffebaf" d="M304 14h15v2h4v3h4v4h3v5h2v16h-2v4h-2v4h-32v-4h-3v-4h-2V28h2v-5h3v-4h4v-3h4z" />
    <g fill="#fbb5b3" className="city-clouds">
      <path d="M39 26h16v-4h13v-5h21v4h10v4h13v4H39zM233 33h9v-3h12v-4h22v4h12v3h58v2H233zm116-21h24V8h21v5h9v3h-54z"/>
    </g>
    {Array.from({ length: 32 }, (_, i) => {
      const h = 14 + (i * 127 % 33);
      return <g key={i} transform={`translate(${i * 15} ${78 - h})`}>
        <path fill="#765398" d="M0 0h16v56H0zM5-4h8v5H5z" />
        <path fill="#463e75" d={`M-2 9h14v49H-2zM3 4h5v6H3zM5 -${i % 8}h1v12H5z`} />
        <rect y="11" width="10" height={h} fill="url(#windows)" opacity={i % 3 ? .75 : .4} />
      </g>;
    })}
    <path fill="#28264a" d="M0 79h480v27H0zM26 16h3v72h-3zm391 0h3v72h-3zM18 20h20v2H18zm392 0h20v2h-20z"/>
    <path stroke="#32294d" fill="none" d="M0 27l26-6q95 37 190 0 101 33 203 0l61 9M216 17v66M0 48h480" />
    <g fill="#f9a69a" className="city-blink"><path d="M26 14h3v2h-3zm390 0h3v2h-3zm-201 1h2v2h-2z"/></g>
    <g className="city-train">
      {[0, 1, 2].map(i => <g key={i} transform={`translate(${10 + 33*i} 59)`}>
        <path fill="#241e45" d="M-1 6h34v15H-1z"/>
        <path fill="#ffe0a4" d="M0 3h31v14H0zm4-2h21v2H4z"/>
        <path fill="#ef5949" d="M0 12h31v4H0z"/>
        <path fill="#403565" d="M2 5h6v5H2zm8 0h6v5h-6zm8 0h5v10h-5zm7 0h5v5h-5z"/>
      </g>)}
      <path fill="#fffcbd" d="M107 12v4h2v-4z" transform="translate(0 59)"/>
    </g>
    <path fill="#ae7faa" d="M0 81h480v2H0zm0 6h480v1H0z"/>
    {Array.from({ length: 11 }, (_, i) => <path key={i} transform={`translate(${44*i} 91)`} fill="#554376" d="M0 0h38L19 13zm0 4 15 11H0zm38 0v11H23z" />)}
  </svg>;
}

export function Print({ seed }: { seed: number }) {
  const colors = [
    ["#506cb4", "#f4a495", "#1b2e61", "#ffda9b"],
    ["#43aaad", "#f7d6a1", "#0a494d", "#fef4cf"],
    ["#d25539", "#f9c779", "#552b37", "#fdebab"],
    ["#839f87", "#e8dda5", "#1e3d3c", "#ec6633"],
    ["#9073b1", "#e3b9b2", "#33264a", "#f8b989"],
  ];
  const i = Math.abs(seed) % colors.length;
  const [sky, water, ink, sun] = colors[i];
  return <svg viewBox="0 0 172 196" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect fill={sky} width="172" height="196" />
    <rect fill={water} y="119" width="172" height="77" />
    <circle cx={i % 2 ? 115 : 56} cy={i === 2 ? 74 : 55} r={26 + i * 4} fill={sun}/>
    <g fill={ink}>
      {i === 0 && <path d="M0 44 65 100l76-24 31-26v75H0zM0 156l42-3 61 43H0z"/>}
      {i === 1 && <><path opacity=".65" d="M0 65q30-8 104 44l68-22v38H0Z"/><path d="M0 38q28 33 39 72l52 24H0zm172 71-68 41 68 19Z" />
        <path fill={sun} d="M84 95v43H65zm3 9v34h16z"/><path d="M60 140h47l-6 6H67z"/></>}
      {i === 2 && <path d="M0 121h172v75H0ZM10 121V63h18v58zm26 0V85h28v36zm33 0V77h15v44zm26 0V63h22v58zm30 0V35h26v86z" />}
      {i === 3 && <path d="M0 83 65 121l80-63 27 14v124H0Z" />}
      {i === 4 && <path d="M0 114 37 88l45 20 50-65 40 47v34H0zm0 57 79-23 93 24v24H0Z"/>}
    </g>
    {i === 3 ? <path d="M61 196q94-42 32-57 40 22-88 57Z" fill={water}/> :
      <path stroke={sun} opacity=".8" strokeWidth="2" d="M18 128h26m81 7h12m-45 19h46m-116-9h30m58 37h31" />}
    <path stroke={i % 2 ? ink : sun} strokeWidth="2" fill="none" d="M42 45q7-2 12 4 4-8 11-8m6 13q4-2 8 2 3-5 9-5"/>
  </svg>;
}

export function Turntable({ spin }: { spin?: string }) {
  return <div className="record-player" title={spin}>
    <div className="record-disc" aria-hidden="true">
      <div className="record-label">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="49" fill="none" stroke="#281e22" />
          <path d="M12 27h76M12 73h76" stroke="#281e22"/>
          <path d="M36 20 43 9l7 11 7-11 7 11zM40 79h20v4H40z" fill="#281e22" />
          <path d="M5 42h25m40 0h25M5 58h25m40 0h25" stroke="#281e22" strokeWidth="4" />
          <circle cx="50" cy="50" r="6" fill="#ded6cb" stroke="#281e22" strokeWidth="3"/>
        </svg>
      </div>
    </div>
    <svg viewBox="0 0 360 340" className="record-arm" aria-hidden="true">
      <path d="M324 31v121l-35 49" fill="none" stroke="#221e19" strokeWidth="11" />
      <path d="M323 31v121l-35 49" fill="none" stroke="#ebe5d5" strokeWidth="6" />
      <circle cx="324" cy="31" r="16" fill="#232223" stroke="#a89d86" strokeWidth="5"/>
      <circle cx="324" cy="31" r="7" fill="#faf6dd"/>
      <path fill="#d96439" stroke="#251e18" strokeWidth="3" d="m290 183 14 10-16 26-17-13z"/>
    </svg>
  </div>;
}

export function Letter() {
  return <div className="postcard-art" aria-hidden="true">
    <svg viewBox="0 0 360 260">
      <g stroke="#9b4940" strokeWidth="2" fill="none" transform="translate(265 79) rotate(12)">
        <circle r="39" strokeDasharray="2 2" strokeWidth="5"/><circle r="33"/>
        <path d="M-116-4q15-11 34 0t34 0t34 0m-102 8q15-11 34 0t34 0t34 0m-102 8q15-11 34 0t34 0t34 0M-21-19h42M-21 19h42M-12-20v39M0-20v39M12-20v39"/>
      </g>
      <path d="M27 121Q129 174 160 90C185 13 68 56 105 87S231 32 327 53" stroke="currentColor" strokeDasharray="4 5" fill="none"/>
      <g className="mail-plane"><path fill="#34738b" d="M53 39 116 8 98 62 80 45l-10 7 1-11Z"/><path fill="#81b6c4" d="M71 41 116 8 80 45l-10 7Z"/></g>
      <path fill="#b9563d" d="m75 132 107-54 105 54v102H75z"/>
      <g className="mail-note">
        <path d="M91 113h181v110H91z" fill="#fffbec" />
        <path d="M111 128h49m-49 9h116m-116 9h86m-86 9h98" stroke="#55798c" strokeWidth="2"/>
      </g>
      <path fill="#e18b63" d="m75 132 108 53 104-53v102H75z"/>
      <path fill="#cc6042" d="m75 234 108-66 104 66Z" />
      <path stroke="#f7dcbb" strokeWidth="4" strokeDasharray="12 6" d="M81 228h200" />
    </svg>
  </div>;
}
