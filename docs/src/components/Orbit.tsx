import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Moon, Sun } from 'lucide-react';
import { sky, type Weather } from './sky';
import { CloudRain, Snowflake, CloudSun } from 'lucide-react';
import { coast } from './coast';
import { sample, nightSample } from './WritingDemo';

const labels = { zh: ['起草', 'AI 精简', '文章预览'], en: ['Draft', 'AI edit', 'Preview'] };
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function ease(value: number) {
  const v = clamp(value);
  return v * v * (3 - 2 * v);
}

function render(
  c: CanvasRenderingContext2D,
  t: number,
  en: boolean,
  offset: number,
  dark: boolean,
  weather: Weather,
) {
  const text = (dark ? nightSample : sample)[en ? 'en' : 'zh'];
  const title = text.title;
  const page = ease((t - 7.35) / 0.85) - ease((t - 11.15) / 0.85);
  function rect(x: number, y: number, w: number, h: number, r: number, color: string) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  }
  function type(str: string, x: number, y: number, size: number, color: string, weight = 500) {
    c.fillStyle = color;
    c.font = weight + ' ' + size + 'px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';
    c.fillText(str, x, y);
    return c.measureText(str).width;
  }
  c.fillStyle = '#0d1a41';
  c.fillRect(0, 0, 720, 420);
  if (page > 0) {
    c.save();
    c.translate(360, 210);
    c.rotate(-0.055 * page);
    rect(-276, -183, 552, 366, 14, '#355dc8');
    c.rotate(0.095 * page);
    rect(-267, -184, 534, 368, 14, '#8db6fb');
    c.restore();
    rect(102 * page, 19 * page, 720 - 204 * page, 420 - 46 * page, 14, '#fffdf7');
    c.save();
    c.globalAlpha = page;
    type(title, 132, 306, en ? 27 : 32, '#11254b', 720);
    type(text.shorter, 132, 351, en ? 17 : 24, '#31425c');
    c.restore();
  }
  c.save();
  c.translate(102 * page, 19 * page);
  c.beginPath();
  c.roundRect(0, 0, 720 - 204 * page, 420 - 177 * page, [14 * page, 14 * page, 0, 0]);
  c.clip();
  c.scale(1 - (page * 204) / 720, 1 - (page * 204) / 720);
  c.translate(0, -67 * page);
  coast(c, t, offset, dark);
  sky(c, t, weather, dark);
  c.restore();
  const review = ease((t - 3.5) / 0.42);
  if (t < 3.92) {
    c.save();
    c.globalAlpha = (1 - review) * ease((12 - t) * 5);
    c.translate(0, -review * 22);
    const shade = c.createLinearGradient(0, 0, 0, 190);
    shade.addColorStop(0, '#0a205baf');
    shade.addColorStop(1, '#0a205b00');
    c.fillStyle = shade;
    c.fillRect(0, 0, 720, 190);
    c.shadowColor = '#10245680';
    c.shadowBlur = 8;
    type('#', 34, 76, 38, '#ffc073', 700);
    const len = Math.floor((0.26 + 0.74 * clamp(t / 1.05)) * title.length);
    const w = type(title.slice(0, len), 74, 76, en ? 34 : 44, 'white', 730);
    const lines = en
      ? [
          'I took a seat next to the window and',
          dark ? 'watched as the moon slowly began to' : 'watched as the sun slowly began to',
          'rise above the sea.',
        ]
      : [
          dark ? '我坐在靠近车窗的位置上，看着月亮' : '我坐在靠近车窗的位置上，看着太阳',
          '一点一点地从海平面上升了起来。',
        ];
    let n = Math.max(0, Math.floor(((t - 1.05) / 1.92) * lines.join('').length));
    let x = w + 80,
      y = 42;
    for (const [i, line] of lines.entries()) {
      if (n > 0) {
        x = 36 + type(line.slice(0, n), 35, 120 + 32 * i, en ? 22 : 24, '#ffffff', 550);
        y = 99 + i * 32;
      }
      n -= line.length;
    }
    if (t < 3 || Math.cos(t * 11) > 0) rect(x, y, 3, 29, 1, '#fff1ad');
    c.restore();
  }
  if (t > 3.5 && t < 7.7) {
    c.save();
    c.globalAlpha = review * (1 - ease((t - 7.14) / 0.5));
    c.translate(36 + (1 - review) * -130, 30 + page * 22);
    c.shadowColor = '#10205255';
    c.shadowBlur = 22;
    rect(0, 0, 446, 167, 16, '#ffffff');
    c.shadowBlur = 0;
    type('✦  ' + (en ? 'Shorten' : 'AI 精简'), 22, 35, 21, '#2559e0', 680);
    const original = en ? 'I took a seat next to the window' : '我坐在靠近车窗的位置上';
    const after = en ? 'From my window seat' : '我靠窗坐着';
    rect(16, 50, 414, 47, 7, '#ffebec');
    const width = type('−   ' + original, 27, 81, en ? 22 : 24, '#973848');
    rect(54, 73, (width - 22) * ease((t - 4) / 0.65), 2, 1, '#b34c51');
    rect(16, 103, 414, 47, 7, '#dff8ef');
    type(
      '+   ' + after.slice(0, Math.ceil(after.length * clamp((t - 4.62) / 0.84))),
      27,
      134,
      en ? 22 : 24,
      '#05674c',
      600,
    );
    const accept = ease((t - 5.43) / 0.4);
    c.globalAlpha *= accept;
    rect(302, 101 + (1 - accept) * 14, 128, 50, 10, t > 6.7 ? '#127057' : '#275adb');
    type(
      t > 6.7 ? (en ? '✓ Applied' : '✓ 已替换') : en ? 'Accept' : '接受修改',
      320,
      134,
      21,
      'white',
      650,
    );
    const k = ease((t - 5.82) / 0.85);
    c.translate(462 - 67 * k, 183 - k * 47);
    c.scale(t > 6.59 && t < 6.75 ? 0.76 : 1, t > 6.59 && t < 6.75 ? 0.76 : 1);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(27, 18);
    c.lineTo(15, 19);
    c.lineTo(9, 31);
    c.closePath();
    c.fillStyle = '#0d204e';
    c.fill();
    c.strokeStyle = 'white';
    c.lineWidth = 2.7;
    c.stroke();
    c.restore();
  }
}

export function Orbit({
  isEn,
  dark,
  toggleDark,
  weather,
  changeWeather,
}: {
  isEn: boolean;
  dark: boolean;
  toggleDark: () => void;
  weather: Weather;
  changeWeather: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const elapsed = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches ? 2.95 : 0.72);
  const repaint = useRef(() => {});
  const [paused, setPaused] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setPaused(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const node = root.current!;
    const canvas = node.querySelector('canvas')!;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    const buttons = node.querySelectorAll('nav button');
    let frame = 0,
      previous = 0,
      visible = false,
      x = 0,
      target = 0;
    function paint() {
      const t = elapsed.current % 12;
      render(ctx!, t, isEn, x, dark, weather);
      const stage = t < 3.5 ? 0 : t < 7.35 ? 1 : 2;
      node.style.setProperty('--scene-played', String(t / 12));
      buttons.forEach((b, i) => {
        if (b.getAttribute('aria-pressed') !== String(i === stage))
          b.setAttribute('aria-pressed', String(i === stage));
      });
    }
    function size() {
      const ratio = Math.max(1, Math.min(2, (canvas.clientWidth * devicePixelRatio) / 720));
      canvas.width = Math.round(720 * ratio);
      canvas.height = Math.round(420 * ratio);
      ctx!.setTransform(canvas.width / 720, 0, 0, canvas.height / 420, 0, 0);
      paint();
    }
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const dt = previous ? Math.min(75, now - previous) : 0;
      if (previous && dt < 31) return;
      previous = now;
      elapsed.current = (elapsed.current + dt / 1000) % 12;
      x += (target - x) * (1 - Math.exp(-dt / 150));
      paint();
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !paused && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function point(e: PointerEvent) {
      if (e.pointerType !== 'touch') target = (e.offsetX / canvas.clientWidth) * 2 - 1;
    }
    function reset() {
      target = 0;
    }
    repaint.current = paint;
    size();
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    document.addEventListener('visibilitychange', sync);
    canvas.addEventListener('pointermove', point);
    canvas.addEventListener('pointerleave', reset);
    return () => {
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('pointermove', point);
      canvas.removeEventListener('pointerleave', reset);
    };
  }, [isEn, paused, dark, weather]);
  const [wish, setWish] = useState(0);
  const weatherLabel = isEn ? 'Change weather' : '切换天气';
  const WeatherIcon = weather === 'clear' ? CloudSun : weather === 'rain' ? CloudRain : Snowflake;
  const switchLabel = dark ? (isEn ? 'Morning bus' : '早班车') : isEn ? 'Night bus' : '夜班车';
  const label = paused
    ? isEn
      ? 'Play animation'
      : '播放动画'
    : isEn
      ? 'Pause animation'
      : '暂停动画';
  return (
    <div ref={root} className="studio-illustration">
      <button
        type="button"
        className="orbit-time"
        title={switchLabel}
        aria-label={switchLabel}
        onClick={toggleDark}
      >
        {dark ? <Sun size={15} /> : <Moon size={15} />}
        <span>{switchLabel}</span>
      </button>
      <button
        type="button"
        className="orbit-weather"
        data-weather={weather}
        title={weatherLabel}
        aria-label={weatherLabel}
        onClick={changeWeather}
      >
        <WeatherIcon size={17} />
      </button>
      {wish > 0 && dark && (
        <span
          aria-hidden="true"
          key={wish}
          className="wish-star"
          onAnimationEnd={() => setWish(0)}
        />
      )}
      <canvas
        tabIndex={0}
        title={dark ? (isEn ? 'Make a wish' : '点亮流星') : weatherLabel}
        onClick={() => (dark ? setWish((v) => v + 1) : changeWeather())}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.currentTarget.click();
          }
        }}
        width={720}
        height={420}
        role="button"
        aria-label={
          dark
            ? isEn
              ? 'The last bus follows the moonlit coast. Make a wish.'
              : '末班车沿着月光下的海岸行驶。点亮流星。'
            : isEn
              ? 'A bus follows the coast at sunrise as a draft becomes a blog post. Change weather.'
              : '日出时早班车沿海岸行驶，草稿经 AI 精简后排成文章。切换天气。'
        }
      />
      <nav aria-label={isEn ? 'Writing animation' : '写作动画'}>
        {labels[isEn ? 'en' : 'zh'].map((name, i) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              elapsed.current = [1.8, 5.86, 8.5][i];
              repaint.current();
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <button
        className="orbit-play"
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
    </div>
  );
}
