import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { showDrawer } from '../../../packages/website/utils/drawer';

export function useDrawer() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open || !ref.current) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    const release = showDrawer(ref.current, () => setOpen(false));
    return () => {
      release?.();
      root.style.overflow = previous;
    };
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);
  return { ref, open, show: () => setOpen(true), close: () => setOpen(false) };
}
