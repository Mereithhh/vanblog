import { toast } from 'sonner';
import { useAdminLocale } from '@/lib/i18n';

export function imageMarkdown(alt: string, src: string) {
  const url = src.replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/ /g, '%20');
  return `![${alt.replace(/[\\[\]]/g, '\\$&').replace(/[\r\n]/g, ' ')}](${url})`;
}

async function pngBlob(src: string): Promise<Blob> {
  const source = new Image();
  if (new URL(src).origin !== location.origin && !src.startsWith('data:')) {
    // Cross-origin hosts must permit anonymous reads. Never proxy private images.
    source.crossOrigin = 'anonymous';
  }
  source.src = src;
  await source.decode();
  const canvas = document.createElement('canvas');
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  canvas.getContext('2d').drawImage(source, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject()), 'image/png'),
  );
}

export function useCopyImage() {
  const { t } = useAdminLocale();
  return async function copy(kind: 'image' | 'markdown' | 'link', url: string, alt = '') {
    try {
      const src = new URL(url, location.origin).href;
      if (kind === 'image') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob(src) })]);
      } else {
        await navigator.clipboard.writeText(kind === 'markdown' ? imageMarkdown(alt, src) : src);
      }
      toast.success(t('copied_' + kind));
    } catch {
      toast.error(t(kind === 'image' ? 'copyImageError' : 'clipboardError'));
    }
  };
}
