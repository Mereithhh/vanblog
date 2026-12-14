import type { EditorView } from '@codemirror/view';
import { useEffect, type RefObject } from 'react';

export function useScrollSync(
  enabled: boolean,
  source: RefObject<EditorView | null>,
  preview: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const editor = source.current?.scrollDOM;
    const reader = preview.current;
    if (!enabled || !editor || !reader) return;

    // Ignore only the scroll we caused. A wheel/touch in the other pane can
    // immediately take over, including while images are changing the height.
    const targets = new Map<HTMLElement, number>();
    function sync(from: HTMLElement, to: HTMLElement) {
      const target = targets.get(from);
      targets.delete(from);
      if (target !== undefined && Math.abs(from.scrollTop - target) < 1) return;
      const range = from.scrollHeight - from.clientHeight;
      if (range <= 0) return;
      const progress = Math.min(1, Math.max(0, from.scrollTop / range));
      to.scrollTop = progress * (to.scrollHeight - to.clientHeight);
      targets.set(to, to.scrollTop);
    }
    const followSource = () => sync(editor, reader);
    const followPreview = () => sync(reader, editor);
    const frame = requestAnimationFrame(followSource);
    editor.addEventListener('scroll', followSource);
    reader.addEventListener('scroll', followPreview);
    return () => {
      cancelAnimationFrame(frame);
      editor.removeEventListener('scroll', followSource);
      reader.removeEventListener('scroll', followPreview);
    };
  }, [enabled, source, preview]);
}
