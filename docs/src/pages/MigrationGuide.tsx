import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Check,
  ChevronDown,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Rss,
  RotateCcw,
} from 'lucide-react';
import './migration.css';

const sources = [
  {
    id: 'wordpress',
    name: 'WordPress',
    label: 'WXR · XML',
    icon: FileCode2,
    color: '#226cac',
    ext: 'xml',
  },
  { id: 'ghost', name: 'Ghost', label: 'JSON', icon: FileJson, color: '#6255ba', ext: 'json' },
  {
    id: 'markdown',
    name: 'Markdown',
    label: 'Hexo · Hugo · Jekyll',
    icon: FileText,
    color: '#13806e',
    ext: 'md',
  },
  {
    id: 'rss',
    name: 'RSS / Atom',
    label: 'XML · RSS · Atom',
    icon: Rss,
    color: '#c25419',
    ext: 'rss',
  },
] as const;
type Translate = (zh: string, en: string) => string;
function migrationCopy(t: Translate) {
  return {
    wordpress: {
      title: t('导出 WordPress 文章', 'Export your WordPress posts'),
      action: t(
        '在旧站后台打开「工具 → 导出」，选「全部内容」，点击「下载导出文件」。保留下载的 .xml 文件。',
        'In WordPress, open Tools → Export, select All content and click Download Export File. Keep the .xml file.',
      ),
      tip: t(
        '只想试几篇？选「文章」并按日期筛选。特色图片需要附件记录，分批导出时可能缺失。',
        'To try a few posts, select Posts and filter by date. Featured images may be missing without attachment records.',
      ),
      fields: t(
        '正文、首个分类、标签、日期、路径名和可匹配的特色图片链接。',
        'Post content, first category, tags, dates, slugs and available featured image URLs.',
      ),
      check: t(
        '检查短代码、相册和嵌入视频。页面与附件不会单独建稿。',
        'Review shortcodes, galleries and video embeds. Pages and attachments are skipped.',
      ),
      url: 'https://wordpress.org/documentation/article/tools-export-screen/',
    },
    ghost: {
      title: t('导出 Ghost 内容', 'Export your Ghost content'),
      action: t(
        '从 Ghost 后台导出站点内容。解压后找到含有文章的 JSON 文件，会员名单和主题文件不用上传。',
        'Export site content from Ghost Admin. Unzip the download and find the posts JSON. Leave out member lists and themes.',
      ),
      tip: t(
        '在 VanBlog 选择文件前，先填 Ghost 原站地址，方便补全图片链接。',
        'Enter your old Ghost site URL in VanBlog before choosing the file to resolve image links.',
      ),
      fields: t(
        'Markdown 或 HTML 正文、公开标签、日期、路径名和封面链接。',
        'Markdown or HTML content, public tags, dates, slugs and cover links.',
      ),
      check: t(
        '核对会员文章权限。只有 Lexical 或 Mobiledoc 数据时，请先转换正文。',
        'Review member access. Convert posts that only contain Lexical or Mobiledoc data first.',
      ),
      url: 'https://ghost.org/help/exports/',
    },
    markdown: {
      title: t('把文章和图片放进同一个 ZIP', 'Zip posts with their images'),
      action: t(
        '找到下方对应的源文件夹，保留文章和图片的相对位置。单篇可以直接选 .md 文件。',
        'Use the source folder below, keeping images in the same relative locations. For one post, choose a .md file directly.',
      ),
      tip: t(
        '每个 ZIP 最多 200 篇、50 MB。根路径图片请改为相对路径，例如 ./images/sea.jpg。',
        'Up to 200 posts and 50 MB per ZIP. Change root-relative image paths to local ones such as ./images/sea.jpg.',
      ),
      fields: t(
        '正文、文件头中的分类、标签、日期和路径名，以及压缩包内匹配的图片。',
        'Body, categories, tags, dates and slugs from front matter, plus matching local images.',
      ),
      check: t(
        '检查模板语法和短代码。Hugo 的 _index.md 会跳过。',
        'Check template syntax and shortcodes. Hugo _index.md files are skipped.',
      ),
      url: '',
    },
    rss: {
      title: t('保存旧站的订阅文件', 'Save a copy of the feed'),
      action: t(
        '打开旧站的 RSS 2.0 或 Atom 订阅地址，用浏览器「另存为」保存 .xml、.rss 或 .atom 文件。',
        'Open your old RSS 2.0 or Atom feed and use Save As in your browser to keep an .xml, .rss or .atom file.',
      ),
      tip: t(
        '对照旧站的篇数和每篇结尾。订阅源可能只包含最近几篇，或只提供摘要。',
        'Compare the post count and endings with your old site. Feeds may contain only recent posts or summaries.',
      ),
      fields: t(
        '订阅文件里已有的标题、正文、日期和标签。',
        'Titles, body text, dates and tags supplied by the feed.',
      ),
      check: t(
        '只有摘要的文章默认不选。缺失的全文需要从旧站另行导出。',
        'Summaries start unchecked. Export missing full text from your old site.',
      ),
      url: '',
    },
  };
}

function Progress({ id, t }: { id: string; t: Translate }) {
  const key = 'vanblog:migration:v1:' + id;
  const tasks = [
    t('备份旧站和图片', 'Back up the site and images'),
    t('导出旧站文章', 'Export the posts'),
    t('检查一篇草稿', 'Review one draft'),
    t('核对图片和旧链接', 'Verify images and old URLs'),
    t('确认可见范围再发布', 'Check visibility and publish'),
  ];
  const [mask, setMask] = useState(() => {
    try {
      return Number(localStorage.getItem(key)) & 31;
    } catch {
      return 0;
    }
  });
  const [temporary, setTemporary] = useState(false);
  function save(value: number) {
    setMask(value);
    try {
      localStorage.setItem(key, String(value));
    } catch {
      setTemporary(true);
    }
  }
  const count = tasks.filter((_, i) => mask & (1 << i)).length;
  return (
    <aside id="migration-checklist" tabIndex={-1} className="move-tasks">
      <div className="flex justify-between items-center gap-2">
        <h2>{t('迁移清单', 'Migration checklist')}</h2>
        <span aria-live="polite">
          {count} / {tasks.length}
        </span>
      </div>
      <progress value={count} max={tasks.length} aria-label={t('完成进度', 'Progress')} />
      {tasks.map((label, i) => (
        <label key={i}>
          <input
            type="checkbox"
            checked={!!(mask & (1 << i))}
            onChange={() => save(mask ^ (1 << i))}
          />
          <span>{label}</span>
        </label>
      ))}
      <div className="move-memory">
        <small>
          {temporary
            ? t('仅本次有效', 'This session only')
            : t('进度保存在本机浏览器', 'Saved in this browser')}
        </small>
        <button disabled={!mask} onClick={() => save(0)}>
          <RotateCcw size={13} />
          {t('重置', 'Reset')}
        </button>
      </div>
    </aside>
  );
}

export function MigrationGuide({ isEn }: { isEn: boolean }) {
  const t: Translate = (zh, en) => (isEn ? en : zh);
  const prefix = isEn ? '/en' : '';
  const [params, setParams] = useSearchParams();
  const source = sources.find((s) => s.id === params.get('from')) || sources[0];
  const copy = migrationCopy(t)[source.id];
  const full = '?view=all&from=' + source.id;
  return (
    <article className="move-guide" data-testid="doc-article-content">
      <nav>
        <Link to={prefix + '/guide/get-started'}>{t('快速开始', 'Get started')}</Link>
        <ChevronRight size={14} />
        {t('迁移指南', 'Migration guide')}
        <Link to={full}>
          <BookOpen size={15} />
          {t('完整文档', 'Full guide')}
        </Link>
      </nav>
      <header>
        <div>
          <h1>{t('把旧博客搬到 VanBlog', 'Move your blog to VanBlog')}</h1>
          <p>
            {t(
              '选择旧博客，先试一篇。文章会存为新草稿，不会覆盖原文或自动发布。',
              'Choose a source and try one post first. Imports create new drafts without overwriting or publishing anything.',
            )}
          </p>
        </div>
        <img src="/migration/transfer.svg" width="300" height="142" alt="" />
      </header>
      <div className="move-sources" role="group" aria-label={t('选择旧博客', 'Choose a source')}>
        {sources.map(({ id, name, icon: Icon, color, label }) => (
          <button
            key={id}
            aria-pressed={source.id === id}
            onClick={() => setParams({ from: id }, { replace: true, preventScrollReset: true })}
          >
            <Icon color={color} size={26} strokeWidth={1.8} />
            <span>
              {name}
              <small>{label}</small>
            </span>
            {id === source.id && <Check className="move-selected" size={15} strokeWidth={3} />}
          </button>
        ))}
      </div>
      <button
        className="move-jump"
        onClick={() => {
          const list = document.getElementById('migration-checklist');
          list?.focus({ preventScroll: true });
          list?.scrollIntoView({ block: 'center' });
        }}
      >
        {t('查看迁移清单', 'View checklist')}
        <ChevronDown size={14} />
      </button>
      <div className="move-layout">
        <div className="move-instructions">
          <section aria-live="polite">
            <h2>{copy.title}</h2>
            <p>{copy.action}</p>
            {source.id === 'markdown' && (
              <dl>
                {[
                  ['Hexo', 'source/_posts'],
                  ['Hugo', 'content/posts'],
                  ['Jekyll', '_posts'],
                ].map(([name, path]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>
                      <code>{path}</code>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <p>{copy.tip}</p>
            <div className="move-actions">
              {copy.url && (
                <a href={copy.url} target="_blank" rel="noreferrer">
                  {t('官方导出说明', 'Export instructions')}
                  <ArrowUpRight size={15} />
                </a>
              )}
              <a download href={'/migration/' + source.id + '.' + source.ext}>
                <Download size={15} />
                {t('下载示例文件', 'Download sample')} .{source.ext}
              </a>
            </div>
            <div className="move-scope">
              <div>
                <strong>{t('可迁入', 'Includes')}</strong>
                {copy.fields}
              </div>
              <div>
                <strong>{t('需核对', 'Review')}</strong>
                {copy.check}
              </div>
            </div>
          </section>
          <section>
            <h2>{t('在 VanBlog 预览', 'Preview in VanBlog')}</h2>
            <p>
              {t(
                '在自己的后台打开「文章管理 → 迁移博客」，拖入导出文件。展开标题预览正文，点「需检查」查看重名、缺图和网址冲突。',
                'Open Posts → Import blog in your dashboard and drop in the export. Expand a title to preview the text. Choose Needs review to check duplicates, missing images and URL conflicts.',
              )}
            </p>
            <p>
              {t(
                '第一次建议点「清空选择」，只勾选一篇带图片的文章。搜索和翻页会保留已勾选的文章。',
                'Choose Clear selection and select one post with images. Search and pagination keep your selections.',
              )}
            </p>
          </section>
          <section>
            <h2>{t('存为草稿，核对后发布', 'Save drafts and review before publishing')}</h2>
            <p>
              {t(
                '点「保存为新草稿」，打开草稿核对排版、日期和访问权限。私密文章需要新密码。关闭窗口前下载报告，失败的条目可以在原窗口重试。',
                'Choose Save as new drafts. Review formatting, dates and visibility. Set new passwords for private posts. Retry failed rows and download the report before closing.',
              )}
            </p>
            <p>
              <strong>{t('上传的图片可公开访问。', 'Uploaded images are public.')}</strong>{' '}
              {t(
                '请先删掉敏感图片。外链图片不会自动转存，停用旧站前先迁走图片，测试旧网址能否跳转。',
                'Remove sensitive images first. Copy externally hosted images separately and test redirects before taking the old site offline.',
              )}
            </p>
          </section>
        </div>
        <div className="move-side">
          <Progress key={source.id} id={source.id} t={t} />
          <details>
            <summary>
              {t('评论和账号会一起迁移吗？', 'What about comments and accounts?')}
              <ChevronDown size={16} />
            </summary>
            <p>
              {t(
                '这里只迁文章。账号、评论、主题和独立页面需要单独处理。',
                'Only posts are imported. Handle users, comments, themes and pages separately.',
              )}{' '}
              <Link to={prefix + '/features/comment'}>
                {t('迁移 Waline 评论', 'Move Waline comments')}
              </Link>
            </p>
          </details>
          <details>
            <summary>
              {t('原来就用 VanBlog？', 'Already using VanBlog?')}
              <ChevronDown size={16} />
            </summary>
            <p>
              <Link to={prefix + '/guide/backup'}>
                {t('用整站备份恢复数据', 'Restore a VanBlog backup')}
              </Link>
            </p>
          </details>
        </div>
      </div>
      <Link className="move-more" to={full}>
        {t('查看文件限制、旧链接设置和常见问题', 'File limits, redirects and troubleshooting')}
        <ChevronRight size={17} />
      </Link>
    </article>
  );
}
