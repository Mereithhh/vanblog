// A continuous tracking shot. World coordinates are in a 720 × 420 frame.
type Pen = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function block(c: Pen, x: number, y: number, w: number, h: number, color: string, r = 0) {
  c.fillStyle = color;
  if (!r) {
    c.fillRect(x, y, w, h);
    return;
  }
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function disc(c: Pen, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function poly(c: Pen, color: string, ...v: number[]) {
  c.beginPath();
  c.moveTo(v[0], v[1]);
  for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
  c.fillStyle = color;
  c.fill();
}
function gradient(c: Pen, y: number, h: number, colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  c.fillStyle = g;
  c.fillRect(0, y, 720, h);
}
function bus(c: Pen, t: number, x: number) {
  c.save();
  c.translate(x, 303);
  block(c, -12, 56, 200, 7, '#101935aa', 4);
  for (const a of [32, 142]) {
    disc(c, a, 49, 14, '#111c31');
    disc(c, a, 49, 8, '#687797');
    disc(c, a, 49, 4, '#faf1d9');
    const dx = 6 * Math.cos(t * 16),
      dy = 6 * Math.sin(t * 16);
    disc(c, a + dx, 49 + dy, 1.8, '#1b273f');
    disc(c, a - dx, 49 - dy, 1.8, '#1b273f');
  }
  c.translate(0, Math.sin(t * 15) * 0.9);
  block(c, 12, -6, 58, 9, '#d6d4c4', 4);
  block(c, 91, -4, 32, 7, '#dee3df', 4);
  block(c, 0, 0, 175, 53, '#fff3cb', 9);
  block(c, 0, 32, 175, 19, '#ff9539', 3);
  block(c, 0, 45, 175, 5, '#db5028');
  block(c, 0, 29, 175, 3, '#fb6234');
  block(c, 5, 6, 166, 22, '#1c3657', 4);
  for (let i = 0; i < 7; i++) {
    const a = 9 + i * 19;
    block(c, a, 8, 15, 17, '#617ea1', 2);
    poly(c, '#ffd79e99', a, 8, a + 14, 8, a, 19);
    if (i !== 2 && i !== 5) {
      disc(c, a + 8, 18, 3.5, '#172951');
      block(c, a + 3, 21, 10, 5, '#172951', 3);
    }
  }
  block(c, 140, 6, 11, 36, '#234167', 1);
  block(c, 154, 8, 14, 17, '#92bfd5', 2);
  poly(c, '#fff3c1', 159, 8, 168, 8, 154, 23, 154, 16);
  block(c, 173, 14, 7, 3, '#142b4f');
  block(c, 178, 14, 3, 8, '#142b4f');
  block(c, 170, 37, 6, 5, '#ffffc7', 1);
  block(c, 0, 37, 4, 6, '#d6372e');
  block(c, 162, 46, 15, 4, '#e4e3cd', 2);
  block(c, 65, 35, 28, 6, '#ffe2aa', 2);
  c.restore();
}

export function coast(c: Pen, t: number, parallax: number) {
  const a = (t * tau) / 12;
  gradient(c, 0, 226, ['#142e76', '#475fc7', '#ec939e', '#ffcb84']);
  const sx = 523 + Math.sin(a) * 20 + parallax * 16,
    sy = 168 + Math.cos(a) * 38;
  const glow = c.createRadialGradient(sx, sy, 20, sx, sy, 195);
  glow.addColorStop(0, '#ffdf85cc');
  glow.addColorStop(1, '#ff976200');
  c.fillStyle = glow;
  c.fillRect(0, 0, 720, 225);
  disc(c, sx, sy, 60, '#fff4b7');
  for (let i = 0; i < 36; i++) {
    const x = (i * 313) % 720,
      y = (i * 73) % 104;
    disc(c, x, y, 1 + 0.55 * Math.sin(a * 3 + i), '#fff8d8ad');
  }
  for (let i = 0; i < 12; i++) {
    const x = ((i * 239 + 900 - t * 75) % 900) - 130,
      y = 104 + ((i * 83) % 106);
    block(c, x, y, 55 + i * 6, 2 + (i % 4), '#ffdeb477', 3);
    block(c, x + 35, y - 6, 24 + i * 3, 3, '#ffc6ae88', 2);
  }
  // Distant cliffs and headlands pass behind the lighthouse.
  for (let i = 0; i < 4; i++) {
    const x = i * 402 - t * 33.5;
    poly(
      c,
      '#826597',
      x - 170,
      226,
      x - 70,
      182,
      x - 50,
      188,
      x,
      169,
      x + 76,
      199,
      x + 108,
      191,
      x + 246,
      226,
    );
  }
  gradient(c, 225, 112, ['#f4aa91', '#598ec9', '#135395', '#142e66']);
  for (let i = 0; i < 120; i++) {
    const depth = (i * 47) % 92,
      width = 3 + ((i * 13) % 46);
    const x = ((i * 397 + 840 - ((t * 70) % 840)) % 840) - 60;
    block(c, x, 227 + depth, width, 1.6, '#fff4db52');
    if (i < 65) {
      const side = Math.sin(i * 35 + a * 3) * (13 + depth * 0.7);
      block(
        c,
        sx + side - width / 2,
        226 + depth,
        width,
        1.5 + Math.sin(i + t * 4) * 0.8,
        '#fff3bbdf',
      );
    }
  }
  c.save();
  c.translate(908 - t * 94 + parallax * 24, 0);
  poly(c, '#374788', -170, 240, -90, 211, -58, 216, -29, 204, 50, 197, 80, 216, 151, 227, 184, 240);
  poly(c, '#192e62', -148, 245, -91, 221, -42, 228, -17, 213, 54, 211, 105, 240, 120, 245);
  poly(c, '#fff3d6', -10, 213, -5, 164, 6, 164, 12, 213);
  poly(c, '#fb674a', -7, 186, -6, 174, 7, 174, 9, 186);
  block(c, -9, 158, 19, 9, '#263865');
  block(c, -5, 159, 11, 6, '#ffdb86');
  poly(c, '#bd4440', -12, 158, 0, 149, 12, 158);
  block(c, 19, 193, 28, 19, '#fed291');
  poly(c, '#cd5047', 14, 195, 32, 183, 51, 195);
  for (let i = 0; i < 3; i++) block(c, 22 + i * 9, 198, 5, 8, '#42558a');
  c.restore();
  for (let i = 0; i < 4; i++) {
    const x = 760 - t * 85 + i * 32,
      y = 77 + Math.sin(a * 2 + i) * 17 + i * 8;
    const wing = Math.sin(t * 5 + i) * 6 - 2;
    c.beginPath();
    c.moveTo(x - 11, y + wing);
    c.quadraticCurveTo(x - 4, y - 3, x, y + 2);
    c.quadraticCurveTo(x + 4, y - 3, x + 11, y + wing);
    c.strokeStyle = '#192e5c';
    c.lineWidth = 2;
    c.stroke();
  }
  // Rail, lane markers and near grasses move at different speeds.
  for (let i = 0; i < 11; i++) {
    const x = i * 84 - ((t * 210) % 84);
    block(c, x, 313, 5, 33, '#233667');
    block(c, x, 312, 5, 4, '#ffd8aa');
  }
  block(c, 0, 317, 720, 4, '#8691a7');
  block(c, 0, 317, 720, 1, '#fff5c6');
  block(c, 0, 340, 720, 80, '#283766');
  block(c, 0, 341, 720, 3, '#c29089');
  block(c, 0, 371, 720, 2, '#7f7284');
  for (let i = 0; i < 8; i++) block(c, i * 120 - ((t * 240) % 120), 380, 60, 4, '#efbb84');
  bus(c, t, 225 - 180 * Math.cos(a) + parallax * 22);
  for (let i = 0; i < 3; i++) {
    const x = i * 480 - ((t * 320) % 480);
    block(c, x, 196, 6, 205, '#101c43');
    block(c, x - 7, 202, 42, 4, '#101c43');
    block(c, x + 22, 206, 13, 5, '#ffde95', 2);
    c.beginPath();
    c.moveTo(x, 210);
    c.quadraticCurveTo(x + 240, 268, x + 480, 210);
    c.strokeStyle = '#152353';
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (let i = 0; i < 80; i++) {
    const x = ((i * 11 + 5280 - t * 440) % 880) - 70;
    const h = 16 + 6 * Math.sin(i * 1.2) + 8 * Math.cos(i * 0.55);
    disc(c, x, 422, Math.max(6, h), '#0d1a41');
    if (i % 3 === 0) {
      poly(
        c,
        '#0d1a41',
        x - 6,
        416,
        x - 10,
        393 - h / 2,
        x + 1,
        408,
        x + 16,
        381 - h / 3,
        x + 8,
        416,
      );
      if (i % 9 === 0) disc(c, x + 15, 381 - h / 3, 2.4, '#ffa157');
    }
  }
  block(c, 0, 411, 720, 9, '#0d1a41');
}
