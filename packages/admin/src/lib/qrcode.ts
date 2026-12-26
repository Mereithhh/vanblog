/**
 * Minimal ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level M, Versions 1-10)
 * Generates crisp offline SVG markup without sending secrets to any third-party service.
 */

interface VersionSpec {
  version: number;
  totalDataBytes: number;
  ecPerBlock: number;
  g1Blocks: number;
  g1DataBytes: number;
  g2Blocks: number;
  g2DataBytes: number;
  alignCenters: number[];
}

const VERSION_SPECS: VersionSpec[] = [
  { version: 1, totalDataBytes: 16, ecPerBlock: 10, g1Blocks: 1, g1DataBytes: 16, g2Blocks: 0, g2DataBytes: 0, alignCenters: [] },
  { version: 2, totalDataBytes: 28, ecPerBlock: 16, g1Blocks: 1, g1DataBytes: 28, g2Blocks: 0, g2DataBytes: 0, alignCenters: [6, 18] },
  { version: 3, totalDataBytes: 44, ecPerBlock: 26, g1Blocks: 1, g1DataBytes: 44, g2Blocks: 0, g2DataBytes: 0, alignCenters: [6, 22] },
  { version: 4, totalDataBytes: 64, ecPerBlock: 18, g1Blocks: 2, g1DataBytes: 32, g2Blocks: 0, g2DataBytes: 0, alignCenters: [6, 26] },
  { version: 5, totalDataBytes: 86, ecPerBlock: 24, g1Blocks: 2, g1DataBytes: 43, g2Blocks: 0, g2DataBytes: 0, alignCenters: [6, 30] },
  { version: 6, totalDataBytes: 108, ecPerBlock: 16, g1Blocks: 4, g1DataBytes: 27, g2Blocks: 0, g2DataBytes: 0, alignCenters: [6, 34] },
  { version: 7, totalDataBytes: 124, ecPerBlock: 18, g1Blocks: 4, g1DataBytes: 31, g2Blocks: 0, g2DataBytes: 0, alignCenters: [6, 22, 38] },
  { version: 8, totalDataBytes: 154, ecPerBlock: 22, g1Blocks: 2, g1DataBytes: 38, g2Blocks: 2, g2DataBytes: 39, alignCenters: [6, 24, 42] },
  { version: 9, totalDataBytes: 182, ecPerBlock: 22, g1Blocks: 3, g1DataBytes: 36, g2Blocks: 2, g2DataBytes: 37, alignCenters: [6, 26, 46] },
  { version: 10, totalDataBytes: 216, ecPerBlock: 26, g1Blocks: 4, g1DataBytes: 43, g2Blocks: 1, g2DataBytes: 44, alignCenters: [6, 28, 50] },
  { version: 11, totalDataBytes: 254, ecPerBlock: 30, g1Blocks: 1, g1DataBytes: 50, g2Blocks: 4, g2DataBytes: 51, alignCenters: [6, 30, 54] },
  { version: 12, totalDataBytes: 290, ecPerBlock: 22, g1Blocks: 6, g1DataBytes: 36, g2Blocks: 2, g2DataBytes: 37, alignCenters: [6, 32, 58] },
  { version: 13, totalDataBytes: 334, ecPerBlock: 22, g1Blocks: 8, g1DataBytes: 37, g2Blocks: 1, g2DataBytes: 38, alignCenters: [6, 34, 62] },
  { version: 14, totalDataBytes: 365, ecPerBlock: 24, g1Blocks: 4, g1DataBytes: 40, g2Blocks: 5, g2DataBytes: 41, alignCenters: [6, 26, 46, 66] },
];

// GF(256) with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

function appendBits(bits: number[], value: number, length: number) {
  for (let i = length - 1; i >= 0; i--) {
    bits.push((value >>> i) & 1);
  }
}

function encodeDataCodewords(payload: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = [];
  // Byte mode indicator: 0100
  appendBits(bits, 0b0100, 4);
  // Character count: 8 bits for v1-v9, 16 bits for v10
  appendBits(bits, payload.length, spec.version <= 9 ? 8 : 16);
  for (const b of payload) {
    appendBits(bits, b, 8);
  }

  const capacityBits = spec.totalDataBytes * 8;
  const terminatorLen = Math.min(4, capacityBits - bits.length);
  appendBits(bits, 0, terminatorLen);
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const out = new Uint8Array(spec.totalDataBytes);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b++) {
      v = (v << 1) | bits[i + b];
    }
    out[byteIdx++] = v;
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < spec.totalDataBytes) {
    out[byteIdx++] = padBytes[padIdx % 2];
    padIdx++;
  }
  return out;
}

function interleaveCodewords(data: Uint8Array, spec: VersionSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < spec.g1Blocks; i++) {
    const blk = data.slice(offset, offset + spec.g1DataBytes);
    offset += spec.g1DataBytes;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEcc(blk, spec.ecPerBlock));
  }
  for (let i = 0; i < spec.g2Blocks; i++) {
    const blk = data.slice(offset, offset + spec.g2DataBytes);
    offset += spec.g2DataBytes;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEcc(blk, spec.ecPerBlock));
  }

  const totalLen =
    spec.totalDataBytes + (spec.g1Blocks + spec.g2Blocks) * spec.ecPerBlock;
  const result = new Uint8Array(totalLen);
  let pos = 0;
  const maxDataLen = Math.max(spec.g1DataBytes, spec.g2DataBytes);

  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) result[pos++] = blk[i];
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      result[pos++] = ec[i];
    }
  }
  return result;
}

function bchFormatBits(mask: number): number {
  // ECC level M = 00
  const data = mask & 0x7;
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) {
      rem ^= 0x537 << i;
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersionBits(version: number): number {
  let rem = version << 12;
  for (let i = 5; i >= 0; i--) {
    if (rem & (1 << (i + 12))) {
      rem ^= 0x1f25 << i;
    }
  }
  return (version << 12) | rem;
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function evaluatePenalty(grid: boolean[][]): number {
  const n = grid.length;
  let penalty = 0;

  // Rule 1: runs of 5+ same color
  for (let r = 0; r < n; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r][c];
      if (grid[r][c + 1] === v && grid[r + 1][c] === v && grid[r + 1][c + 1] === v) {
        penalty += 3;
      }
    }
  }

  // Rule 4: dark ratio balance
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) dark++;
    }
  }
  const percent = (dark * 100) / (n * n);
  penalty += Math.floor(Math.abs(percent - 50) / 5) * 10;

  return penalty;
}

export function generateQrMatrix(text: string): boolean[][] {
  const payload = new TextEncoder().encode(text);
  const spec = VERSION_SPECS.find((s) => {
    const headerBytes = s.version <= 9 ? 2 : 3;
    return payload.length + headerBytes <= s.totalDataBytes;
  });
  if (!spec) {
    throw new Error('QR payload exceeds supported length');
  }

  const size = 17 + 4 * spec.version;
  const modules: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFunc = (r: number, c: number, val: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    modules[r][c] = val;
    isFunc[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        setFunc(r, c, inOuter && (inBorder || inInner));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns (skip only the 3 positions overlapping finder patterns)
  const centers = spec.alignCenters;
  for (const rCenter of centers) {
    for (const cCenter of centers) {
      const overlapsFinder =
        (rCenter <= 8 && cCenter <= 8) ||
        (rCenter <= 8 && cCenter >= size - 9) ||
        (rCenter >= size - 9 && cCenter <= 8);
      if (overlapsFinder) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(rCenter + dr, cCenter + dc, dist !== 1);
        }
      }
    }
  }

  // Reserve format info areas + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
  }
  for (let i = 0; i < 7; i++) {
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Version info for version >= 7
  if (spec.version >= 7) {
    const vBits = bchVersionBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((vBits >>> i) & 1);
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data + ECC bits
  const dataCodewords = encodeDataCodewords(payload, spec);
  const fullCodewords = interleaveCodewords(dataCodewords, spec);
  let bitIdx = 0;
  const totalBits = fullCodewords.length * 8;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let vert = 0; vert < size; vert++) {
      const r = upward ? size - 1 - vert : vert;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFunc[r][c]) {
          let bit = false;
          if (bitIdx < totalBits) {
            bit = Boolean((fullCodewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1);
          }
          modules[r][c] = bit;
          bitIdx++;
        }
      }
    }
  }

  // Pick best mask
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestGrid = modules;

  const applyFormat = (grid: boolean[][], mask: number) => {
    const fBits = bchFormatBits(mask);
    // Around top-left finder
    for (let i = 0; i <= 5; i++) grid[8][i] = Boolean((fBits >>> (14 - i)) & 1);
    grid[8][7] = Boolean((fBits >>> 8) & 1);
    grid[8][8] = Boolean((fBits >>> 7) & 1);
    grid[7][8] = Boolean((fBits >>> 6) & 1);
    for (let i = 0; i <= 5; i++) grid[5 - i][8] = Boolean((fBits >>> (5 - i)) & 1);

    // Bottom-left & top-right
    for (let i = 0; i <= 6; i++) grid[size - 1 - i][8] = Boolean((fBits >>> (14 - i)) & 1);
    for (let i = 0; i <= 7; i++) grid[8][size - 8 + i] = Boolean((fBits >>> (7 - i)) & 1);
  };

  for (let mask = 0; mask < 8; mask++) {
    const candidate = modules.map((row, r) =>
      row.map((val, c) => (isFunc[r][c] ? val : maskCondition(mask, r, c) ? !val : val)),
    );
    applyFormat(candidate, mask);
    const penalty = evaluatePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  void bestMask;
  return bestGrid;
}

export function generateQrSvg(text: string, quietZone = 4): string {
  const matrix = generateQrMatrix(text);
  const size = matrix.length;
  const total = size + quietZone * 2;
  const paths: string[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        paths.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${paths.join('')}" fill="#000000"/></svg>`;
}
