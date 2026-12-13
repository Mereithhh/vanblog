import { Controller, Get, Header } from '@nestjs/common';
import { SettingProvider } from 'src/provider/setting/setting.provider';
import { MetaProvider } from 'src/provider/meta/meta.provider';

@Controller()
export class RobotsController {
  constructor(
    private readonly settingProvider: SettingProvider,
    private readonly metaProvider: MetaProvider,
  ) {}

  @Get('/robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  async getRobotsTxt(): Promise<string> {
    const meta = await this.metaProvider.getAll();
    const siteInfo: any = meta?.siteInfo || {};
    const customRobots = String(siteInfo.robotsTxt || '').trim();
    if (customRobots) {
      return customRobots + '\n';
    }
    const baseUrl = String(siteInfo.baseUrl || '').replace(/\/+$/, '');
    const aiPolicy = String(siteInfo.aiCrawlerPolicy || 'allow_all');

    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin/',
      'Disallow: /api/admin/',
    ];

    if (aiPolicy === 'search_only') {
      lines.push(
        '',
        '# Allow AI Search & Citation Crawlers',
        'User-agent: OAI-SearchBot',
        'Allow: /',
        'User-agent: PerplexityBot',
        'Allow: /',
        'User-agent: Claude-SearchBot',
        'Allow: /',
        '',
        '# Disallow AI Training Crawlers',
        'User-agent: GPTBot',
        'Disallow: /',
        'User-agent: ClaudeBot',
        'Disallow: /',
        'User-agent: Google-Extended',
        'Disallow: /',
        'User-agent: CCBot',
        'Disallow: /',
      );
    } else if (aiPolicy === 'block_ai') {
      lines.push(
        '',
        '# Block AI Crawlers',
        'User-agent: OAI-SearchBot',
        'Disallow: /',
        'User-agent: GPTBot',
        'Disallow: /',
        'User-agent: ClaudeBot',
        'Disallow: /',
        'User-agent: Claude-SearchBot',
        'Disallow: /',
        'User-agent: PerplexityBot',
        'Disallow: /',
        'User-agent: Google-Extended',
        'Disallow: /',
        'User-agent: CCBot',
        'Disallow: /',
      );
    }

    if (baseUrl) {
      lines.push('', `Sitemap: ${baseUrl}/sitemap.xml`);
    }
    return lines.join('\n') + '\n';
  }
}
