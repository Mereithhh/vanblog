import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { SearchStaticOption } from 'src/types/setting.dto';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { StaticProvider } from 'src/provider/static/static.provider';
import { ArticleProvider } from 'src/provider/article/article.provider';
import { DraftProvider } from 'src/provider/draft/draft.provider';
import { ISRProvider } from 'src/provider/isr/isr.provider';
import { MetaProvider } from 'src/provider/meta/meta.provider';
import { config } from 'src/config';
import { checkTrue } from 'src/utils/checkTrue';
import { ApiToken } from 'src/provider/swagger/token';
import { sanitizePagination } from 'src/utils/pagination';

@ApiTags('img')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/img')
export class ImgController {
  constructor(
    private readonly staticProvider: StaticProvider,
    private readonly articleProvider: ArticleProvider,
    private readonly draftProvider: DraftProvider,
    private readonly isrProvider: ISRProvider,
    private readonly metaProvider: MetaProvider,
  ) {}
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile() file: any,
    @Query('favicon') favicon?: string,
    @Query('waterMarkText') waterMarkText?: string,
    @Query('withWaterMark') withWaterMark?: string,
  ) {
    let isFavicon = false;
    if (favicon && favicon == 'true') {
      isFavicon = true;
    }
    // 只有这里开启水印，并且设置里也开启水印，才能触发水印，双保险。避免后台某些表单上传图片也触发了水印。
    const updateConfig = {
      withWaterMark: checkTrue(withWaterMark),
      waterMarkText,
    };
    const res = await this.staticProvider.upload(file, 'img', isFavicon, undefined, updateConfig);
    return {
      statusCode: 200,
      data: res,
    };
  }

  @Post('upload-batch')
  @UseInterceptors(FilesInterceptor('files', 20))
  async uploadBatch(
    @UploadedFiles() files: any[],
    @Query('waterMarkText') waterMarkText?: string,
    @Query('withWaterMark') withWaterMark?: string,
  ) {
    const updateConfig = {
      withWaterMark: checkTrue(withWaterMark),
      waterMarkText,
    };
    const results = await Promise.all(
      (files || []).map(async (file) => {
        try {
          const uploaded = await this.staticProvider.upload(file, 'img', false, undefined, updateConfig);
          return { name: file.originalname, ok: true, ...uploaded };
        } catch (err: any) {
          return { name: file?.originalname, ok: false, error: err?.message || '上传失败' };
        }
      }),
    );
    return { statusCode: 200, data: results };
  }

  @Get('unused')
  async getUnusedImages() {
    const drafts = await this.draftProvider.getAll();
    const meta = await this.metaProvider.getAll();
    const draftContents = (drafts || []).map((d: any) => d.content || '');
    const extraRefs = [JSON.stringify(meta || {})];
    const data = await this.staticProvider.findUnusedImages(draftContents, extraRefs);
    return { statusCode: 200, data };
  }

  @Post('unused/cleanup')
  async cleanupUnusedImages() {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const drafts = await this.draftProvider.getAll();
    const meta = await this.metaProvider.getAll();
    const draftContents = (drafts || []).map((d: any) => d.content || '');
    const extraRefs = [JSON.stringify(meta || {})];
    const unused: any = await this.staticProvider.findUnusedImages(draftContents, extraRefs);
    const list = Array.isArray(unused) ? unused : unused?.unused || [];
    const signs = list.map((item: any) => item.sign).filter(Boolean);
    const data = await this.staticProvider.batchDeleteBySigns(signs);
    return { statusCode: 200, data: { ...data, scanned: signs.length } };
  }

  @Post('batch-delete')
  async batchDelete(@Body() body: { signs: string[] }) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.staticProvider.batchDeleteBySigns(body?.signs || []);
    return { statusCode: 200, data };
  }

  @Post('test-s3')
  async testS3(@Body() body: any) {
    const data = await this.staticProvider.testS3Connection(body?.s3Config || body);
    return { statusCode: 200, data };
  }

  @Get('all')
  async getAll() {
    const res = await this.staticProvider.getAll('img', 'public');
    return {
      statusCode: 200,
      data: res,
    };
  }

  @Post('scan')
  async scanImgsOfArticles() {
    if (config.demo && config.demo == 'true') {
      return {
        statusCode: 401,
        message: '演示站禁止修改此项！',
      };
    }
    const res = await this.staticProvider.scanLinksOfArticles();
    return {
      statusCode: 200,
      data: res,
    };
  }
  @Post('transfer-remote')
  async transferRemote(@Body() body: { content?: string; siteHost?: string }) {
    if (config.demo && config.demo == 'true') {
      return {
        statusCode: 401,
        message: '演示站禁止修改此项！',
      };
    }
    const siteInfo = await this.metaProvider.getSiteInfo();
    const res = await this.staticProvider.transferRemoteImages(body?.content || '', {
      siteBaseUrl: siteInfo?.baseUrl,
      siteHosts: body?.siteHost ? [body.siteHost] : [],
    });
    return {
      statusCode: 200,
      data: res,
    };
  }
  @Post('rewrite-base-url')
  async rewriteBaseUrl(@Body() body: { oldBase?: string; newBase?: string }) {
    if (config.demo && config.demo == 'true') {
      return {
        statusCode: 401,
        message: '演示站禁止修改此项！',
      };
    }
    const articles = await this.articleProvider.rewriteBaseUrl(body?.oldBase, body?.newBase);
    const drafts = await this.draftProvider.rewriteBaseUrl(body?.oldBase, body?.newBase);
    if (articles.updated > 0) {
      this.isrProvider.activeAll('域名改写触发增量渲染！');
    }
    return {
      statusCode: 200,
      data: {
        articlesUpdated: articles.updated,
        draftsUpdated: drafts.updated,
        replacements: articles.replacements + drafts.replacements,
      },
    };
  }
  @Post('export')
  async exportAllImgs() {
    const res = await this.staticProvider.exportAllImg();
    return {
      statusCode: 200,
      data: res,
    };
  }
  @Delete('/all/delete')
  async deleteALL() {
    if (config.demo && config.demo == 'true') {
      return {
        statusCode: 401,
        message: '演示站禁止修改此项！',
      };
    }
    const res = await this.staticProvider.deleteAllIMG();
    return {
      statusCode: 200,
      data: res,
    };
  }
  @Delete('/:sign')
  async delete(@Param('sign') sign: string) {
    if (config.demo && config.demo == 'true') {
      return {
        statusCode: 401,
        message: '演示站禁止修改此项！',
      };
    }
    const res = await this.staticProvider.deleteOneBySign(sign);
    return {
      statusCode: 200,
      data: res,
    };
  }
  @Get('')
  async getByOption(
    @Query('page') page: number,
    @Query('pageSize') pageSize = 5,
    @Query('keyword') keyword?: string,
    @Query('search') search?: string,
    @Query('storageType') storageType?: any,
  ) {
    const paging = sanitizePagination(page, pageSize);
    const option: SearchStaticOption = {
      page: paging.page,
      pageSize: paging.pageSize,
      staticType: 'img',
      view: 'public',
      keyword: keyword || search,
      storageType,
    };
    const data = await this.staticProvider.getByOption(option);
    return {
      statusCode: 200,
      data,
    };
  }
}
