export const homepage = {
  zh: {
    title: 'VanBlog · 在自己的服务器上写博客',
    description: '用 VanBlog 写文章、传照片、回评论，一个后台就够了。它免费开源，还能接入你常用的 AI，帮你改稿。',
  },
  en: {
    title: 'VanBlog · A blog on your own server',
    description: 'VanBlog is open-source blogging software. Write posts, upload photos and reply to comments in one place. Connect your preferred AI service for editing suggestions.',
  },
};

export const siteOrigin = 'https://vanblog.mereith.com';

export function pageTitle(title: string) {
  return title.includes('VanBlog') ? title : title + ' · VanBlog';
}

export function shareCard(slug: string, version: string) {
  const path = slug.replace(/^en\//, '');
  const blog = path === 'blog' || path.startsWith('blog/');
  const screenshot = blog ? 'admin-editor-light' : 'agent-split-editor-light';
  return {
    image: `${siteOrigin}/assets/v2/${screenshot}.webp?v=${version}`,
    type: path.startsWith('blog/') ? 'article' : 'website',
  };
}
