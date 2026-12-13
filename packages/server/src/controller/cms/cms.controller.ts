import { Body, Controller, Get, Post, Put, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { config } from 'src/config';
import { ArticleProvider } from 'src/provider/article/article.provider';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { CategoryProvider } from 'src/provider/category/category.provider';
import { ISRProvider } from 'src/provider/isr/isr.provider';
import { MetaProvider } from 'src/provider/meta/meta.provider';
import { SettingProvider } from 'src/provider/setting/setting.provider';
import { ApiToken } from 'src/provider/swagger/token';

@ApiTags('headless-cms')
@Controller('/api/public/cms')
export class PublicCmsController {
  constructor(
    private readonly articleProvider: ArticleProvider,
    private readonly categoryProvider: CategoryProvider,
    private readonly metaProvider: MetaProvider,
    private readonly settingProvider: SettingProvider,
  ) {}

  private async getSafePublicArticles() {
    const all = await this.articleProvider.getAll('public', false, false);
    const cats = (await this.categoryProvider.getAllCategories(true, true).catch(() => [])) as any[];
    const blockedCategories = new Set(
      (cats || [])
        .filter((c: any) => Boolean(c?.hide) || Boolean(c?.private))
        .map((c: any) => c.name),
    );
    return (all || []).filter(
      (a: any) => !a.hidden && !a.private && !blockedCategories.has(a.category),
    );
  }

  private applyCors(res: Response, corsOrigins?: string) {
    const origin = String(corsOrigins || '*').trim() || '*';
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'public, max-age=30, must-revalidate');
  }

  @Get('manifest')
  async getManifest(@Res() res: Response) {
    const [meta, cms, articles] = await Promise.all([
      this.metaProvider.getAll(),
      this.settingProvider.getCmsSetting(),
      this.getSafePublicArticles(),
    ]);
    const siteInfo: any = meta?.siteInfo || {};
    const categories = Array.from(new Set(articles.map((a: any) => a.category).filter(Boolean)));
    const tags = Array.from(
      new Set(articles.flatMap((a: any) => (Array.isArray(a.tags) ? a.tags : []))),
    );
    this.applyCors(res, cms.corsOrigins);
    res.status(200).json({
      statusCode: 200,
      data: {
        cmsVersion: '2.1.0',
        headlessCmsMode: cms.headlessCmsMode,
        externalFrontendUrl: cms.externalFrontendUrl,
        siteName: siteInfo.siteName || 'VanBlog',
        siteDesc: siteInfo.siteDesc || '',
        author: siteInfo.author || '',
        siteLanguage: siteInfo.siteLanguage || 'zh-CN',
        baseUrl: siteInfo.baseUrl || '',
        totalArticles: articles.length,
        categories,
        tags,
        endpoints: {
          export: '/api/public/cms/export',
          meta: '/api/public/meta',
          llms: '/llms.txt',
          llmsFull: '/llms-full.txt',
          feedJson: '/feed.json',
          mcp: '/api/mcp',
        },
      },
    });
  }

  @Get('export')
  async exportBundle(@Res() res: Response) {
    const [meta, cms, articles] = await Promise.all([
      this.metaProvider.getAll(),
      this.settingProvider.getCmsSetting(),
      this.getSafePublicArticles(),
    ]);
    const siteInfo: any = meta?.siteInfo || {};
    const categories = Array.from(new Set(articles.map((a: any) => a.category).filter(Boolean)));
    const tags = Array.from(
      new Set(articles.flatMap((a: any) => (Array.isArray(a.tags) ? a.tags : []))),
    );
    this.applyCors(res, cms.corsOrigins);
    res.status(200).json({
      statusCode: 200,
      data: {
        exportedAt: new Date().toISOString(),
        cmsVersion: '2.1.0',
        headlessCmsMode: cms.headlessCmsMode,
        siteInfo: {
          siteName: siteInfo.siteName || 'VanBlog',
          siteDesc: siteInfo.siteDesc || '',
          author: siteInfo.author || '',
          authorDesc: siteInfo.authorDesc || '',
          authorLogo: siteInfo.authorLogo || '',
          siteLogo: siteInfo.siteLogo || '',
          favicon: siteInfo.favicon || '',
          baseUrl: siteInfo.baseUrl || '',
          siteLanguage: siteInfo.siteLanguage || 'zh-CN',
          copyrightAggreement: siteInfo.copyrightAggreement || 'BY-NC-SA',
          beianNumber: siteInfo.beianNumber || '',
        },
        about: meta?.about || { content: '' },
        links: meta?.links || [],
        socials: meta?.socials || [],
        menus: meta?.menus || [],
        categories,
        tags,
        articles: articles.map((a: any) => ({
          id: a.id,
          pathname: a.pathname || '',
          title: a.title,
          content: a.content || '',
          category: a.category || '',
          tags: Array.isArray(a.tags) ? a.tags : [],
          cover: a.cover || '',
          top: Number(a.top) || 0,
          author: a.author || siteInfo.author || '',
          createdAt: a.createdAt ? new Date(a.createdAt).toISOString() : null,
          updatedAt: a.updatedAt ? new Date(a.updatedAt).toISOString() : null,
        })),
      },
    });
  }
}

@ApiTags('admin-cms')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/cms')
export class AdminCmsController {
  constructor(
    private readonly settingProvider: SettingProvider,
    private readonly isrProvider: ISRProvider,
  ) {}

  @Get('setting')
  async getSetting() {
    const data = await this.settingProvider.getCmsSetting();
    return { statusCode: 200, data };
  }

  @Put('setting')
  async updateSetting(@Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.settingProvider.updateCmsSetting(body || {});
    this.isrProvider.activeAll('更新 Headless CMS 配置触发刷新');
    return { statusCode: 200, data };
  }

  @Post('webhook/test')
  async testWebhook() {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.isrProvider.triggerCmsWebhook('manual webhook test from VanBlog Admin');
    return { statusCode: 200, data };
  }
}
