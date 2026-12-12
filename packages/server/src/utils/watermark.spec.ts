import sharp from 'sharp';
import { addWaterMarkToIMG, generateWaterMark } from './watermark';

const TEXT_WITHOUT_DOT = 'mereith';
const TEXT_WITH_DOT_SHORT = 'a.b';
const TEXT_WITH_DOT_DOMAIN = 'example.com';

function countOpaquePixels(data: Buffer): number {
  let count = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 10) {
      count += 1;
    }
  }
  return count;
}

async function createSolidImage(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 20, g: 30, b: 40, alpha: 1 },
    },
  })
    .png()
    .toBuffer();
}

async function diffPixels(a: Buffer, b: Buffer): Promise<number> {
  const ra = await sharp(a).ensureAlpha().raw().toBuffer();
  const rb = await sharp(b).ensureAlpha().raw().toBuffer();
  let diff = 0;
  for (let i = 0; i < Math.min(ra.length, rb.length); i += 4) {
    if (
      Math.abs(ra[i] - rb[i]) > 2 ||
      Math.abs(ra[i + 1] - rb[i + 1]) > 2 ||
      Math.abs(ra[i + 2] - rb[i + 2]) > 2
    ) {
      diff += 1;
    }
  }
  return diff;
}

describe('generateWaterMark', () => {
  it('renders watermark text without a dot', async () => {
    const logo = await generateWaterMark(TEXT_WITHOUT_DOT);
    expect(countOpaquePixels(logo.bitmap.data)).toBeGreaterThan(50);
  });

  it('renders watermark text that contains a dot (#322)', async () => {
    const short = await generateWaterMark(TEXT_WITH_DOT_SHORT);
    expect(countOpaquePixels(short.bitmap.data)).toBeGreaterThan(30);

    const domain = await generateWaterMark(TEXT_WITH_DOT_DOMAIN);
    expect(countOpaquePixels(domain.bitmap.data)).toBeGreaterThan(50);
  });

  it('expands canvas width for long domain strings', async () => {
    const logo = await generateWaterMark('very-long-subdomain.example.com');
    expect(logo.bitmap.width).toBeGreaterThanOrEqual(500);
  });
});

describe('addWaterMarkToIMG', () => {
  it('composites watermark onto source image', async () => {
    const srcBuf = await createSolidImage(800, 600);
    const marked = await addWaterMarkToIMG(srcBuf, TEXT_WITHOUT_DOT);
    expect(await diffPixels(srcBuf, marked)).toBeGreaterThan(50);
  });

  it('composites domain watermark with dot onto source image', async () => {
    const srcBuf = await createSolidImage(800, 600);
    const withDot = await addWaterMarkToIMG(srcBuf, TEXT_WITH_DOT_DOMAIN);
    expect(await diffPixels(srcBuf, withDot)).toBeGreaterThan(50);
  });
});
