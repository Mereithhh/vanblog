import positioning from '../../positioning.json';

export const homepage = positioning.homepage;

export const siteOrigin = 'https://vanblog.mereith.com';

export function pageTitle(title: string) {
  return title.includes('VanBlog') ? title : title + ' · VanBlog';
}

export function shareCard(slug: string, version: string) {
  const path = slug.replace(/^en\//, '');
  const blog = path === 'blog' || path.startsWith('blog/');
  const screenshot = path === 'blog/vanblog-2-8-1'
    ? 'article-reader-light'
    : blog || path === 'features/editor' ? 'admin-editor-light' : 'agent-split-editor-light';
  return {
    image: `${siteOrigin}/assets/v2/${screenshot}.webp?v=${version}`,
    type: path.startsWith('blog/') ? 'article' : 'website',
  };
}
