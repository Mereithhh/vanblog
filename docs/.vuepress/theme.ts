import { getDirname, path } from '@vuepress/utils';
import { hopeTheme } from 'vuepress-theme-hope';

const __dirname = getDirname(import.meta.url);

export default hopeTheme({
  hostname: 'https://vanblog.mereith.com',

  docsRepo: 'Mereithhh/vanblog',
  docsBranch: 'master',
  docsDir: 'docs',
  author: {
    name: 'Mereith',
    url: 'https://www.mereith.com',
  },

  darkmode: 'switch',
  iconAssets: 'fontawesome-with-brands',

  logo: '/logo.svg',

  repo: 'Mereithhh/vanblog',

  locales: {
    '/': {
      navbar: [
        '/intro',
        '/guide/get-started',
        {
          text: '主题市场',
          icon: 'palette',
          link: '/marketplace/themes.html',
        },
        {
          text: '插件市场',
          icon: 'plug',
          link: '/marketplace/plugins.html',
        },
        {
          text: '功能文档',
          icon: 'cubes',
          children: [
            '/features/',
            '/features/i18n.html',
            '/features/ai-mcp.html',
            '/features/agent-skill.html',
          ],
        },
        {
          text: 'v1.1 更新',
          icon: 'sparkles',
          link: '/changelog.html',
        },
        '/faq/',
        {
          text: 'Demo',
          icon: 'laptop-code',
          link: 'https://blog-demo.mereith.com',
        },
        {
          text: '交流群',
          icon: 'fab fa-qq',
          link: 'https://jq.qq.com/?_wv=1027&k=5NRyK2Sw',
        },
      ],
      sidebar: 'structure',
      footer: 'GPL-3.0 协议',
      displayFooter: true,
    },
    '/en/': {
      navbar: [
        {
          text: 'Get Started',
          icon: 'rocket',
          link: '/en/guide/get-started.html',
        },
        {
          text: 'Themes',
          icon: 'palette',
          link: '/en/marketplace/themes.html',
        },
        {
          text: 'Plugins',
          icon: 'plug',
          link: '/en/marketplace/plugins.html',
        },
        {
          text: 'Features',
          icon: 'cubes',
          children: [
            '/en/features/i18n.html',
            '/en/features/ai-mcp.html',
            '/en/features/agent-skill.html',
          ],
        },
        {
          text: 'Changelog',
          icon: 'sparkles',
          link: '/changelog.html',
        },
        {
          text: 'Live Demo',
          icon: 'laptop-code',
          link: 'https://blog-demo.mereith.com',
        },
      ],
      sidebar: 'structure',
      footer: 'GPL-3.0 License',
      displayFooter: true,
    },
  },

  pageInfo: ['Author', 'Original', 'Date', 'Category', 'Tag', 'ReadingTime'],

  plugins: {
    comment: {
      provider: 'Giscus',
      repo: 'mereithhh/vanblog-comment',
      repoId: 'R_kgDOHtQfpQ',
      category: 'Announcements',
      categoryId: 'DIC_kwDOHtQfpc4CQZcs',
    },

    mdEnhance: {
      align: true,
      codetabs: true,
      figure: true,
      imgLazyload: true,
      imgSize: true,
      include: {
        deep: true,
        resolvePath: (filePath, cwd) => {
          if (filePath.startsWith('@'))
            return filePath.replace('@', path.resolve(__dirname, '../'));

          return path.resolve(cwd, filePath);
        },
      },
      tabs: true,
      tasklist: true,
    },
  },
});
