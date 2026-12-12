import sharp from 'sharp';

const WATERMARK_MIN_WIDTH = 500;
const WATERMARK_HEIGHT = 150;
const LOGO_MARGIN_PERCENTAGE = 5 / 100;

function escapeXml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function estimateTextWidth(text: string, fontSize: number): number {
  let units = 0;
  for (const ch of text) {
    units += ch.charCodeAt(0) > 127 ? 1.05 : 0.62;
  }
  return Math.ceil(units * fontSize);
}

export interface WatermarkResult {
  buffer: Buffer;
  bitmap: {
    width: number;
    height: number;
    data: Buffer;
  };
}

export const generateWaterMark = async (waterMark: string): Promise<WatermarkResult> => {
  const safeText = String(waterMark || '').trim() || 'VanBlog';
  const fontSize = 84;
  const paddingX = 28;
  const width = Math.max(WATERMARK_MIN_WIDTH, estimateTextWidth(safeText, fontSize) + paddingX * 2);
  const height = WATERMARK_HEIGHT;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <text x="${width - paddingX}" y="${Math.round(height * 0.68)}" text-anchor="end"
      font-family="sans-serif, DejaVu Sans, Arial, Helvetica"
      font-size="${fontSize}" font-weight="600"
      fill="#a7a7a7" fill-opacity="0.82">${escapeXml(safeText)}</text>
  </svg>`;

  const rendered = sharp(Buffer.from(svg));
  const { data, info } = await rendered
    .clone()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pngBuffer = await rendered.png().toBuffer();

  return {
    buffer: pngBuffer,
    bitmap: {
      width: info.width,
      height: info.height,
      data,
    },
  };
};

export const addWaterMarkToIMG = async (srcImage: Buffer, waterMarkText: string): Promise<Buffer> => {
  const base = sharp(srcImage);
  const meta = await base.metadata();
  const imgWidth = meta.width || 0;
  const imgHeight = meta.height || 0;
  if (!imgWidth || !imgHeight) {
    return srcImage;
  }

  const watermark = await generateWaterMark(waterMarkText);
  const xMargin = Math.round(imgWidth * LOGO_MARGIN_PERCENTAGE);
  const yMargin = Math.round(imgWidth * LOGO_MARGIN_PERCENTAGE);
  const maxLogoWidth = Math.max(1, imgWidth - 2 * xMargin);
  const maxLogoHeight = Math.max(1, imgHeight - 2 * yMargin);

  let overlayBuf = watermark.buffer;
  let logoWidth = watermark.bitmap.width;
  let logoHeight = watermark.bitmap.height;

  if (logoWidth > maxLogoWidth || logoHeight > maxLogoHeight) {
    const scale = Math.min(maxLogoWidth / logoWidth, maxLogoHeight / logoHeight);
    const targetW = Math.max(1, Math.floor(logoWidth * scale));
    const targetH = Math.max(1, Math.floor(logoHeight * scale));
    const resized = await sharp(overlayBuf)
      .resize(targetW, targetH, { fit: 'inside' })
      .png()
      .toBuffer({ resolveWithObject: true });
    overlayBuf = resized.data;
    logoWidth = resized.info.width;
    logoHeight = resized.info.height;
  }

  const left = Math.max(0, imgWidth - logoWidth - xMargin);
  const top = Math.max(0, imgHeight - logoHeight - yMargin);

  const composited = base.composite([
    {
      input: overlayBuf,
      left,
      top,
      blend: 'over',
    },
  ]);

  if (meta.format === 'jpeg' || meta.format === 'jpg') {
    return composited.jpeg().toBuffer();
  }
  if (meta.format === 'webp') {
    return composited.webp().toBuffer();
  }
  if (meta.format === 'avif') {
    return composited.avif().toBuffer();
  }
  return composited.png().toBuffer();
};
