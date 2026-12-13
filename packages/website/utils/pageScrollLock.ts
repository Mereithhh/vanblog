import { useEffect } from "react";

// Search can also open over a drawer via Ctrl+K. Closing either overlay must
// leave the other locked, then restore the site's own overflow rules.
type Root = { style: { overflow: string } };
const locks = new WeakMap<Root, { previous: string; count: number }>();

export function lockPageScroll(root: Root) {
  let state = locks.get(root);
  if (!state) {
    state = { previous: root.style.overflow, count: 0 };
    locks.set(root, state);
    root.style.overflow = "hidden";
  }
  state.count++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--state.count === 0) {
      root.style.overflow = state.previous;
      locks.delete(root);
    }
  };
}

export function usePageScrollLock(active: boolean) {
  useEffect(() => {
    if (active) return lockPageScroll(document.documentElement);
  }, [active]);
}
