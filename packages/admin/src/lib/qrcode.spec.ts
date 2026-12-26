import { describe, expect, it } from 'vitest';
import { generateQrMatrix, generateQrSvg } from './qrcode';

describe('Offline QR code SVG generator', () => {
  it('generates valid QR matrix with finder and timing patterns for otpauth URI', () => {
    const uri =
      'otpauth://totp/VanBlog:admin?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=VanBlog&algorithm=SHA1&digits=6&period=30';
    const matrix = generateQrMatrix(uri);
    const n = matrix.length;
    expect(n).toBeGreaterThanOrEqual(21);
    expect((n - 17) % 4).toBe(0);

    // Top-left finder corners and center
    expect(matrix[0][0]).toBe(true);
    expect(matrix[0][6]).toBe(true);
    expect(matrix[6][0]).toBe(true);
    expect(matrix[3][3]).toBe(true);
    expect(matrix[1][1]).toBe(false);

    // Top-right & bottom-left finder centers
    expect(matrix[3][n - 4]).toBe(true);
    expect(matrix[n - 4][3]).toBe(true);

    // Dark module
    expect(matrix[n - 8][8]).toBe(true);
  });

  it('produces crisp self-contained SVG markup', () => {
    const svg = generateQrSvg('otpauth://totp/VanBlog:admin?secret=JBSWY3DPEHPK3PXP&issuer=VanBlog');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('viewBox="0 0 ');
    expect(svg).toContain('fill="#000000"');
    expect(svg.endsWith('</svg>')).toBe(true);
  });
});
