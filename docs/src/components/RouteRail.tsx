import { useEffect, useRef } from 'react';
import { BusFront } from 'lucide-react';

export function RouteRail({ isEn }: { isEn: boolean }) {
  const rail = useRef<HTMLElement>(null);
  const names = isEn
    ? ['Start', 'Editor', 'AI', 'Themes', 'Terminus']
    : ['出发', '写作', 'AI', '主题', '终点站'];
  useEffect(() => {
    const el = rail.current!,
      home = el.parentElement!;
    const stops = Array.from(
      home.querySelectorAll<HTMLElement>('.studio-intro,.studio-section,.last-stop'),
    );
    let frame = 0,
      positions: number[] = [];
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      let i = 0;
      while (i < positions.length - 2 && y >= positions[i + 1]) i++;
      const fraction = Math.max(
        0,
        Math.min(1, (y - positions[i]) / Math.max(1, positions[i + 1] - positions[i])),
      );
      el.style.setProperty('--route', (i + fraction) * 25 + '%');
      el.querySelectorAll('button').forEach((button, index) =>
        button.setAttribute('aria-current', index === Math.round(i + fraction) ? 'step' : 'false'),
      );
    };
    const measure = () => {
      const end = document.documentElement.scrollHeight - innerHeight;
      positions = stops.map((s, i) =>
        i === 0 ? 0 : Math.min(end, scrollY + s.getBoundingClientRect().top - 100),
      );
      update();
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(home);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', scroll);
    };
  }, []);
  return (
    <nav ref={rail} className="route-rail" aria-label={isEn ? 'Bus stops' : '沿途车站'}>
      {names.map((name, i) => (
        <button
          type="button"
          key={i}
          aria-label={name}
          onClick={() =>
            rail.current?.parentElement
              ?.querySelectorAll('.studio-intro,.studio-section,.last-stop')
              [i]?.scrollIntoView({
                block: 'start',
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
          }
        >
          <span>{name}</span>
        </button>
      ))}
      <BusFront aria-hidden size={23} />
    </nav>
  );
}
