// Shared with the documentation app. Keep this independent of either React runtime.
export function showDrawer(panel: HTMLDialogElement, dismiss: () => void) {
  const desktop = window.matchMedia("(min-width: 1024px)");
  if (desktop.matches) {
    dismiss();
    return;
  }
  const events = new AbortController();
  const { signal } = events;
  const trigger = document.querySelector<HTMLElement>('[aria-controls="' + panel.id + '"]');
  if (!panel.open) {
    panel.showModal();
    // A scrollable outline may get initial focus before its first button.
    panel.querySelector<HTMLButtonElement>(".vb-drawer-close")?.focus({ preventScroll: true });
  }
  panel.addEventListener("cancel", event => {
    event.preventDefault();
    dismiss();
  }, { signal });
  panel.addEventListener("click", event => {
    if (event.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX >= box.right) dismiss();
  }, { signal });
  desktop.addEventListener("change", dismiss, { signal });
  window.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      dismiss();
      return;
    }
    if (event.key !== "Tab") return;
    const links = panel.querySelectorAll<HTMLElement>("button:not(:disabled),a[href]");
    const first = links[0], last = links[links.length - 1];
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }, { signal, capture: true });

  let start: Touch | undefined;
  panel.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : undefined;
  }, { signal, passive: true });
  panel.addEventListener("touchend", event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const delta = (end.clientX - start.clientX) * (panel.dataset.side === "right" ? 1 : -1);
    if (delta > 68 && delta > 2 * Math.abs(end.clientY - start.clientY)) dismiss();
    start = undefined;
  }, { signal, passive: true });

  return () => {
    events.abort();
    panel.close();
    if (!desktop.matches && document.activeElement === document.body) {
      trigger?.focus({ preventScroll: true });
    }
  };
}
