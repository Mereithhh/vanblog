export const hasThemePreview = import.meta.env.VITE_THEME_PREVIEWS === '1';

export function themePreviewUrl(id: string | undefined, isEn: boolean, dark: boolean) {
  const params = new URLSearchParams();
  if (id) params.set('theme', id);
  if (isEn) params.set('lang', 'en');
  if (dark) params.set('mode', 'dark');
  return '/theme-preview.html' + (params.size ? '?' + params.toString() : '');
}

export function themeImageUrl(id: string, mode: 'light' | 'dark') {
  return `/assets/themes/${id}-${mode}.webp?v=${__VANBLOG_VERSION__}`;
}

export function previewLabel(shell: string | undefined, isEn: boolean) {
  if (!hasThemePreview) return isEn ? 'View image' : '查看大图';
  if (shell === 'motion') return isEn ? 'Try animation' : '体验动效';
  if (shell === 'gallery') return isEn ? 'Browse photos' : '浏览画廊';
  return isEn ? 'Full preview' : '全屏预览';
}
