import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Maximize2, Minimize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { coast } from './coast';
import { hasThemePreview, previewLabel, themeImageUrl, themePreviewUrl } from '../lib/themePreview';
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
  const [zoom, setZoom] = useState(false);
  const viewer = useRef<HTMLDivElement>(null);
  const label = zoom ? (isEn ? 'Fit window' : '查看全图') : isEn ? 'Zoom in' : '放大查看';
  useEffect(() => {
    if (!zoom) return;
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
        tabIndex={zoom ? 0 : undefined}
        aria-label={tab.label}
      >
        <a href={'https://' + tab.url} target="_blank" rel="noopener noreferrer">
          <img
            key={tab.id}
            src={tab.src + '?v=' + __VANBLOG_VERSION__}
            alt={tab.label}
            width={1440} height={900}
            loading="lazy"
          />
        </a>
      </div>
    </div>
  );
}

function Scene({
  dark,
  weather = 'clear',
}: {
  dark: boolean;
  weather?: Weather;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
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
  }, [dark, weather]);
  return <canvas aria-hidden="true" ref={canvas} width={1440} height={840} />;
}

const themes = __THEME_SHOWCASE__.featured;
const gestures: Record<string, [string, string]> = {
  'pixel-transit': ['拖动列车，看看下一站', 'Drag the train to another stop'],
  'vinyl-room': ['转动唱片切换曲目', 'Spin the record to change tracks'],
  'photo-journal': ['左右滑动照片，点右上角放大', 'Swipe through the photos or expand one'],
  'paper-harbor': ['点文章编号，让帆船靠岸', 'Pick a post number to move the boat'],
  'star-atlas': ['点星星，沿星座读文章', 'Pick a star to explore a post'],
  'film-arc': ['左右拖动底片', 'Drag the prints to browse'],
  airmail: ['从收件箱里拆一封信', 'Open a letter from the inbox'],
};

export function ThemeDeck({ isEn, dark }: { isEn: boolean; dark: boolean }) {
  const [index, setIndex] = useState(0);
  const theme = themes[index];
  const language = isEn ? 'en' : 'zh';
  const mode = dark ? 'dark' : 'light';
  const image = themeImageUrl(theme.id, mode);
  const preview = hasThemePreview ? themePreviewUrl(theme.id, isEn, dark) : image;
  const hint = hasThemePreview && gestures[theme.id]?.[isEn ? 1 : 0];
  const [loaded, setLoaded] = useState('');
  const embed = `/assets/themes/${theme.id}.html?v=${__VANBLOG_VERSION__}&mode=${mode}&lang=${language}`;

  return (
    <div className="theme-deck">
      <div className="theme-choices" role="group" aria-label={isEn ? 'Choose a theme' : '挑选主题'}>
        {themes.map((item, i) => (
          <button key={item.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
            <img loading="lazy" alt="" src={themeImageUrl(item.id, mode)} />
            <span>{item.shell === 'studio' ? 'Studio' : item[language]}</span>
            {i === index && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <figure className="theme-proof">
        <div className="theme-stage" data-live={hint ? true : undefined}>
          <a href={preview} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
            <img key={image} src={image} loading="lazy" width="1440" height="900" alt="" />
          </a>
          {hint && (
            <iframe
              key={embed} src={embed} title={theme[language] + ' · ' + hint}
              data-loaded={loaded === embed}
              onLoad={event => {
                if (event.currentTarget.contentDocument?.documentElement.dataset.showcase === theme.id) setLoaded(embed);
              }}
            />
          )}
        </div>
        <figcaption aria-live="polite">
          <Link to={(isEn ? '/en' : '') + '/marketplace/themes?preview=' + theme.id}>
            {theme[language]} · {isEn ? 'Compare' : '明暗对比'}
          </Link>
          {hint && loaded === embed && <span>{hint}</span>}
          <a href={preview} target="_blank" rel="noopener noreferrer" className="studio-text-link">
            {previewLabel(hint ? undefined : theme.shell, isEn)} <ArrowUpRight size={16} />
          </a>
        </figcaption>
      </figure>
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
        <Scene dark={dark} weather={weather} />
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
