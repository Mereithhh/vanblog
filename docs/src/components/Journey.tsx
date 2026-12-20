import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Maximize2, Minimize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { coast } from './coast';
import { sample, nightSample } from './WritingDemo';
import './journey.css';
import { Ticket } from './Ticket';
import { sky, cat, type Weather } from './sky';

const focus: Record<string, number> = {
  'agent-split': 1,
  editor: 0.28,
  'agent-full': 0.55,
  mcp: 0.36,
  ota: 0.25,
  storefront: 0.48,
  dashboard: 0.33,
};

export function StudioFrame({
  tab,
  isEn,
}: {
  tab: { id: string; src: string; label: string; url: string };
  isEn: boolean;
}) {
  const [zoom, setZoom] = useState(() => matchMedia('(max-width:840px)').matches);
  useEffect(() => {
    const mobile = matchMedia('(max-width:840px)');
    const sync = () => setZoom(mobile.matches);
    mobile.addEventListener('change', sync);
    return () => mobile.removeEventListener('change', sync);
  }, []);
  const viewer = useRef<HTMLDivElement>(null);
  const label = zoom ? (isEn ? 'Fit window' : '查看全图') : isEn ? 'Zoom in' : '放大查看';
  useEffect(() => {
    const el = viewer.current!;
    const position = () => {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) * (focus[tab.id] ?? 0.5);
      el.scrollTop = 0;
    };
    const observer = new ResizeObserver(position);
    observer.observe(el);
    observer.observe(el.querySelector('img')!);
    position();
    return () => observer.disconnect();
  }, [tab.id, zoom]);
  return (
    <div className="studio-window">
      <div className="window-bar">
        <i />
        <span>{tab.url}</span>
        <button onClick={() => setZoom(!zoom)} aria-label={label} title={label}>
          {zoom ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          <span>{label}</span>
        </button>
      </div>
      <div
        ref={viewer}
        className={'window-scroll ' + (zoom ? 'window-toggle' : '')}
        tabIndex={0}
        aria-label={tab.label}
      >
        <a href={'https://' + tab.url} target="_blank" rel="noopener noreferrer">
          <img
            key={tab.id}
            src={tab.src + '?v=' + __VANBLOG_VERSION__}
            alt={tab.label}
            loading="lazy"
          />
        </a>
      </div>
    </div>
  );
}

function Scene({
  dark,
  stop = false,
  weather = 'clear',
}: {
  dark: boolean;
  stop?: boolean;
  weather?: Weather;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    if (!stop) {
      coast(ctx, 3.05, 0, dark);
      return;
    }
    let frame = 0,
      start = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function animate(time: number) {
      if (!start) start = time;
      const v = reduced.matches ? 1 : Math.min(1, (time - start) / 2700);
      coast(ctx!, 3.25, 0, dark, 1 - (1 - v) ** 2);
      sky(ctx!, 3.25, weather, dark);
      if (v < 1) frame = requestAnimationFrame(animate);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          frame = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [dark, stop, weather]);
  return <canvas aria-hidden="true" ref={canvas} width={1440} height={840} />;
}

type Theme = { id: string; zh: string; en: string };
export function ThemeDeck({
  themes,
  isEn,
  dark,
}: {
  themes: Theme[];
  isEn: boolean;
  dark: boolean;
}) {
  const [index, setIndex] = useState(0);
  const theme = themes[index];
  const language = isEn ? 'en' : 'zh';
  const text = (dark ? nightSample : sample)[language];
  return (
    <div className="theme-deck">
      <div className="theme-choices" role="group" aria-label={isEn ? 'Choose a theme' : '挑选主题'}>
        {themes.map((item, i) => (
          <button key={item.id} aria-pressed={i === index} onClick={() => setIndex(i)}>
            <img
              loading="lazy"
              alt=""
              src={
                '/assets/themes/' +
                item.id +
                '-' +
                (dark ? 'dark' : 'light') +
                '.webp?v=' +
                __VANBLOG_VERSION__
              }
            />
            <span>{item[language]}</span>
            {i === index && <Check size={16} />}
          </button>
        ))}
      </div>
      <div className="theme-proof" data-look={theme.id} data-night={dark}>
        <div className="proof-top">
          <span>
            {isEn ? 'Sample layout' : '排版示例'} · {theme[language]}
          </span>
          <Link to={(isEn ? '/en' : '') + '/marketplace/themes?preview=' + theme.id}>
            {isEn ? 'Full theme' : '完整主题'}
            <ArrowUpRight size={14} />
          </Link>
        </div>
        <article key={theme.id + language} aria-live="polite">
          <div className="proof-cover">
            <Scene dark={dark} />
          </div>
          <div className="proof-copy">
            <small>{index === 3 ? '~/posts/coast.md' : isEn ? 'Travel notes' : '旅行随笔'}</small>
            <h3>{text.title}</h3>
            <p>
              {text.opening} {text.shorter}
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}

export function LastStop({
  dark,
  isEn,
  weather,
}: {
  dark: boolean;
  isEn: boolean;
  weather: Weather;
}) {
  const [boarded, setBoarded] = useState(false);
  const label = isEn ? 'Take the cat along' : '带小猫上车';
  const kitty = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = kitty.current!.getContext('2d');
    if (c) {
      c.setTransform(2, 0, 0, 2, 0, 0);
      cat(c, 24, 40);
    }
  }, []);
  const prefix = isEn ? '/en' : '';
  return (
    <section className="last-stop">
      <div>
        <h2>{isEn ? 'Where will your first post take you?' : '下一站，写下你的故事。'}</h2>
        <div className="flex gap-4 items-center flex-wrap">
          <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
            {isEn ? 'Get started' : '安装 VanBlog'}
            <ArrowRight size={16} />
          </Link>
          <Link to={prefix + '/advanced/migrate'} className="studio-text-link">
            {isEn ? 'Import your posts' : '迁入已有文章'}
            <ArrowRight size={16} />
          </Link>
        </div>
        <Ticket {...{ dark, isEn, weather, boarded }} />
      </div>
      <aside className="station">
        <Scene dark={dark} stop weather={weather} />
        <button
          type="button"
          className="station-cat"
          aria-label={label}
          title={label}
          aria-pressed={boarded}
          onClick={() => setBoarded((v) => !v)}
        >
          <canvas width={96} height={96} ref={kitty} />
        </button>
      </aside>
    </section>
  );
}
