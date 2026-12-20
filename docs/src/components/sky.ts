export type Weather = 'clear' | 'rain' | 'snow';
export function sky(c: CanvasRenderingContext2D, t: number, weather: Weather, night: boolean) {
  if (weather === 'clear') return;
  c.save();
  const snow = weather === 'snow';
  c.fillStyle = snow ? '#deeaff31' : '#11285055';
  c.fillRect(0, 0, 720, 420);
  if (snow) {
    c.fillStyle = '#e9f6ff';
    c.fillRect(0, 316, 720, 3);
    c.fillRect(0, 340, 720, 5);
    for (let x = 0; x < 730; x += 9) {
      c.beginPath();
      c.arc(x, 403 + 6 * Math.sin(x * 0.042), 12, 0, 7);
      c.fill();
    }
  } else {
    for (let i = 0; i < 32; i++) {
      c.fillStyle = i % 3 ? '#a4cfff6b' : '#ffde97a3';
      c.fillRect(((i * 93 + 3600 - t * 300) % 900) - 60, 366 + (i % 27), 6 + (i % 30), 1.5);
    }
  }
  for (let i = 0; i < 146; i++) {
    const depth = (i % 3) + 1;
    const x =
      ((i * 193 + 2700 - t * 75 * depth) % 900) - 50 + (snow ? Math.sin(i + t * 1.57) * 17 : 0);
    const y = ((i * 397 + t * (snow ? 40 : 160) * depth) % 480) - 30;
    c.globalAlpha = 0.28 + depth * 0.17;
    if (snow) {
      c.fillStyle = 'white';
      c.beginPath();
      c.arc(x, y, depth * 0.88, 0, 7);
      c.fill();
    } else {
      c.lineWidth = depth * 0.49;
      c.strokeStyle = night ? '#a0dfff' : '#d2efff';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - depth * 3, y + depth * 6);
      c.stroke();
      if (i < 18) {
        const drop = 40 + ((i * 83 + t * 6) % 315);
        c.fillStyle = '#c8efff40';
        c.beginPath();
        c.ellipse(x, drop, 3.6, 6, 0, 0, 7);
        c.fill();
        c.fillStyle = '#ffffffa0';
        c.fillRect(x - 2, drop - 3, 1.5, 3);
      }
    }
  }
  c.restore();
}
export function cat(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.lineWidth = 4;
  c.strokeStyle = '#1b182a';
  c.fillStyle = '#1b182a';
  c.beginPath();
  c.moveTo(2, 0);
  c.quadraticCurveTo(23, 4, 17, -12);
  c.stroke();
  c.beginPath();
  c.ellipse(0, -8, 9, 11, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(-10, -30);
  c.lineTo(-4, -25);
  c.lineTo(4, -25);
  c.lineTo(10, -30);
  c.lineTo(10, -16);
  c.lineTo(-10, -16);
  c.fill();
  c.fillStyle = '#ffd36c';
  for (const dx of [-6, 3]) c.fillRect(dx, -22, 3, 3);
  c.fillStyle = 'white';
  c.fillRect(-4, -13, 8, 6);
  c.restore();
}
