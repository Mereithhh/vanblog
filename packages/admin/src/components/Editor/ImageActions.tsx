import { Copy, Link2, Image as ImageIcon } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';
import { useCopyImage } from '@/lib/useCopyImage';
import { Button } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';

// Keep controls outside both the editable DOM and the sanitized preview HTML.
export function ImageActions({ host }: { host: RefObject<HTMLElement | null> }) {
  const { t } = useAdminLocale();
  const copy = useCopyImage();
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const root = host.current;
    if (!root) return;
    const reveal = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element) || target.closest('[data-image-actions]')) return;
      setImage(
        target instanceof HTMLImageElement && target.closest('.vb-preview, .ProseMirror') ? target : null,
      );
    };
    const hide = () => setImage(null);
    // A finger leaving the screen also fires pointerleave. Keep actions
    // available until the next tap elsewhere, a scroll or a resize.
    const leave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') hide();
    };
    root.addEventListener('pointerover', reveal);
    root.addEventListener('pointerdown', reveal);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      root.removeEventListener('pointerover', reveal);
      root.removeEventListener('pointerdown', reveal);
      root.removeEventListener('pointerleave', leave);
      root.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [host]);

  if (!image?.isConnected || !image.src) return null;
  const box = image.getBoundingClientRect();
  const parent = host.current.getBoundingClientRect();
  const pane = image.closest('.vb-preview, .vb-tiptap')?.getBoundingClientRect() || parent;

  return (
    <div
      data-image-actions
      className="absolute z-20 flex rounded-lg border border-border bg-card p-1 shadow-md"
      style={{
        top: Math.min(pane.bottom - 46, Math.max(box.top, pane.top) + 4) - parent.top,
        right: parent.right - Math.min(pane.right, Math.max(pane.left + 184, box.right)) + 4,
      }}
      onMouseDown={(event) => event.preventDefault()}
    >
      {(
        [
          ['image', ImageIcon],
          ['markdown', Copy],
          ['link', Link2],
        ] as const
      ).map(([kind, Icon]) => (
        <Button
          key={kind}
          variant="ghost"
          size={kind === 'image' ? 'sm' : 'icon'}
          data-testid={'copy-' + kind}
          title={t('copy_' + kind)}
          aria-label={t('copy_' + kind)}
          onClick={() => void copy(kind, image.src, image.alt)}
        >
          <Icon className="size-4" />
          {kind === 'image' && t('copy_image')}
        </Button>
      ))}
    </div>
  );
}
