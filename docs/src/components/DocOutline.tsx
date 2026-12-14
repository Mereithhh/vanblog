import { List } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDrawer } from './useDrawer';
import type { DocHeading } from '@/lib/docsRegistry';

export function DocOutline({ headings, isEn }: { headings: DocHeading[]; isEn: boolean }) {
  const { open, show, close, ref } = useDrawer();
  const rail = useRef<HTMLElement>(null);
  const [active, setActive] = useState('');
  const title = isEn ? 'On this page' : '本页目录';

  useEffect(() => {
    const elements = headings.map(h => document.getElementById(h.id)).filter((el): el is HTMLElement => !!el);
    if (!elements.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = elements[0];
      for (const heading of elements) {
        if (heading.getBoundingClientRect().top > 120) break;
        current = heading;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = elements[elements.length - 1];
      }
      setActive(current.id);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [headings]);

  useEffect(() => {
    const container = open ? ref.current?.querySelector('.vb-drawer-scroll') : rail.current;
    const row = container?.querySelector('[aria-current]');
    if (!container || !row) return;
    const box = container.getBoundingClientRect();
    const rect = row.getBoundingClientRect();
    if (rect.top < box.top || rect.bottom > box.bottom) {
      container.scrollTop += rect.top - box.top - (box.height - rect.height) / 2;
    }
  }, [active, open, ref]);

  const links = (
    <nav aria-label={title} className="doc-outline">
      {headings.map(h => (
        <a key={h.id} href={'#' + h.id} aria-current={active === h.id ? 'location' : undefined}
          onClick={close} className={h.level === 3 ? 'doc-subheading' : ''}>
          {h.text}
        </a>
      ))}
    </nav>
  );

  if (!headings.length) return null;
  return (
    <>
      <aside ref={rail} className="hidden lg:block doc-rail">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><List size={17} />{title}</div>
        {links}
      </aside>
      <button type="button" aria-label={title} aria-controls="docs-outline" aria-expanded={open}
        onClick={show} className="lg:hidden fixed z-20 right-4 bottom-8 p-3 bg-card rounded-xl shadow-md border border-border">
        <List size={20} />
      </button>
      <dialog ref={ref} id="docs-outline" data-side="right" className="vb-drawer" aria-label={title}>
        <div className="vb-drawer-head">
          <strong>{title}</strong>
          <button type="button" className="vb-drawer-close" aria-label={isEn ? 'Close' : '关闭目录'} onClick={close} />
        </div>
        <div className="vb-drawer-scroll">{links}</div>
      </dialog>
    </>
  );
}
