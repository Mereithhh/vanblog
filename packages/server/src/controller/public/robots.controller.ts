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
    const customRobots = String((meta?.siteInfo as any)?.robotsTxt || '').trim();
    if (customRobots) {
      return customRobots + '\n';
    }
    const baseUrl = String(meta?.siteInfo?.baseUrl || '').replace(/\/+$/, '');
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin/',
      'Disallow: /api/admin/',
    ];
    if (baseUrl) {
      lines.push(`Sitemap: ${baseUrl}/sitemap.xml`);
    }
    return lines.join('\n') + '\n';
  }
}
