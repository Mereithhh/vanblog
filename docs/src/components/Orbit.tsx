import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { CoverArt } from '../../../packages/website/components/ThemeLayouts/CoverArt';

export function Orbit({ isEn }: { isEn: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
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
    if (paused) return;
    const node = root.current!;
    const lines = node.querySelectorAll('ellipse');
    const circles = node.querySelectorAll('circle');
    let frame = 0,
      previous = 0,
      visible = false;
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const dt = previous ? Math.min(64, now - previous) : 0;
      if (previous && dt < 32) return;
      previous = now;
      elapsed.current += dt;
      const t = (elapsed.current * Math.PI) / 8000;
      const ease = 1 - Math.exp(-dt / 270);
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      circles.forEach((circle, i) => {
        const depth = i ? 1 : 0.58;
        circle.setAttribute(
          'transform',
          'translate(' +
            depth * (x * 18 + Math.sin(t) * 11) +
            ' ' +
            depth * (y * 16 - Math.sin(t * 2) * 8) +
            ')',
        );
      });
      lines.forEach((line, i) => {
        const phase = i * 0.083;
        const angle = -27 + i * 0.48 + Math.sin(t * 2 - phase) * 4.6 + x * (3 + phase);
        const rise = Math.sin(t + phase) * 16 + y * (7 + phase * 5);
        line.setAttribute('transform', 'translate(0 ' + rise + ') rotate(' + angle + ' 204 314)');
      });
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    function point(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const box = node.getBoundingClientRect();
      tx = (2 * (event.clientX - box.left)) / box.width - 1;
      ty = (2 * (event.clientY - box.top)) / box.height - 1;
    }
    function reset() {
      tx = ty = 0;
    }
    document.addEventListener('visibilitychange', sync);
    node.addEventListener('pointermove', point);
    node.addEventListener('pointerleave', reset);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', sync);
      node.removeEventListener('pointermove', point);
      node.removeEventListener('pointerleave', reset);
    };
  }, [paused]);
  const label = paused
    ? isEn
      ? 'Play animation'
      : '播放动画'
    : isEn
      ? 'Pause animation'
      : '暂停动画';
  return (
    <div ref={root} className="studio-illustration">
      <CoverArt variant="orbit" seed={0} />
      <button type="button" aria-label={label} title={label} onClick={() => setPaused(!paused)}>
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
    </div>
  );
}
