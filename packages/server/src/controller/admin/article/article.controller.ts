import { MetaProvider } from 'src/provider/meta/meta.provider';
import { washUrl } from 'src/utils/washUrl';
import { portableMarkdown } from 'src/utils/portableMarkdown';
import { editorKey, requireEditor, editFields } from 'src/utils/editorAccess';
import { rejectDemoWrite } from 'src/utils/demo';
import {
  Body,
  Controller,
  Delete,
  Get,
  Optional,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import compressing from 'compressing';
import { ApiHeader, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { CreateArticleDto, UpdateArticleDto } from 'src/types/article.dto';
import { SortOrder } from 'src/types/sort';
import { ArticleProvider } from 'src/provider/article/article.provider';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ISRProvider } from 'src/provider/isr/isr.provider';
import { PipelineProvider } from 'src/provider/pipeline/pipeline.provider';
import { RevisionProvider } from 'src/provider/revision/revision.provider';
import { PluginProvider } from 'src/provider/plugin/plugin.provider';
import { ApiToken } from 'src/provider/swagger/token';
import { sanitizePagination } from 'src/utils/pagination';
import { assertArticleHasPassword } from 'src/utils/articleAccess';
@ApiTags('article')
@ApiToken
@UseGuards(...AdminGuard)
@Controller('/api/admin/article')
export class ArticleController {
  constructor(
    private readonly articleProvider: ArticleProvider,
    private readonly isrProvider: ISRProvider,
    private readonly pipelineProvider: PipelineProvider,
    @Optional() private readonly revisionProvider?: RevisionProvider,
    @Optional() private readonly pluginProvider?: PluginProvider,
    @Optional() private readonly metaProvider?: MetaProvider,
  ) {}

  @Get('/')
  async getByOption(
    @Query('page') page: number,
    @Query('pageSize') pageSize = 5,
    @Query('toListView') toListView = false,
    @Query('regMatch') regMatch = true,
    @Query('category') category?: string,
    @Query('tags') tags?: string,
    @Query('title') title?: string,
    @Query('sortCreatedAt') sortCreatedAt?: SortOrder,
    @Query('sortTop') sortTop?: SortOrder,
    @Query('sortViewer') sortViewer?: SortOrder,
    @Query('startTime') startTime?: string,
    @Query('endTime') endTime?: string,
    @Req() req?: any,
  ) {
    const paging = sanitizePagination(page, pageSize, { allowUnlimited: true });
    const option = {
      page: paging.page,
      pageSize: paging.pageSize,
      category,
      tags,
      title,
      sortCreatedAt,
      sortTop,
      startTime,
      endTime,
      toListView,
      regMatch,
      sortViewer,
    };
    const data = await this.articleProvider.getByOption(option, false, editorKey(req));
    return {
      statusCode: 200,
      data,
    };
  }

  @Get('/export/markdown-zip')
  async exportAllMarkdownZip(@Res() res: Response, @Query('images') images?: string) {
    const base = washUrl((await this.metaProvider?.getSiteInfo())?.baseUrl || 'blog.invalid');
    const articles = await this.articleProvider.getAll('admin', true);
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-md-export-'));
    try {
      const mdDir = path.join(tmpDir, 'articles');
      fs.mkdirSync(mdDir, { recursive: true });
      for (const art of articles || []) {
        const safeTitle = String(art.title || `article-${art.id}`)
          .replace(/[\\/:*?"<>|]/g, '_')
          .slice(0, 80);
        const dir = images === '1' ? path.join(mdDir, String(art.id) + '-' + safeTitle) : mdDir;
        fs.mkdirSync(dir, { recursive: true });
        const article =
          images === '1'
            ? portableMarkdown(art.content || '', art.cover || '', dir, base)
            : { body: art.content || '', cover: art.cover || '' };
        const fmLines = [
          '---',
          `id: ${art.id}`,
          `title: ${JSON.stringify(art.title || '')}`,
          `category: ${JSON.stringify(art.category || '')}`,
          `tags: ${JSON.stringify(art.tags || [])}`,
          `pathname: ${JSON.stringify(art.pathname || '')}`,
          `cover: ${JSON.stringify(article.cover)}`,
          `series: ${JSON.stringify(art.series || '')}`,
          `chapter: ${art.chapter || 0}`,
          `comment: ${!art.disableComments}`,
          `top: ${art.top || 0}`,
          `hidden: ${Boolean(art.hidden)}`,
          `private: ${Boolean(art.private)}`,
          `createdAt: ${art.createdAt ? new Date(art.createdAt).toISOString() : ''}`,
          `updatedAt: ${art.updatedAt ? new Date(art.updatedAt).toISOString() : ''}`,
          '---',
          '',
          article.body,
        ];
        fs.writeFileSync(path.join(dir, `${art.id}-${safeTitle}.md`), fmLines.join('\n'), 'utf8');
      }
      const zipPath = path.join(tmpDir, 'vanblog-articles-markdown.zip');
      await compressing.zip.compressDir(mdDir, zipPath);
      res.download(zipPath, 'vanblog-articles-markdown.zip', () => {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {
          // ignore cleanup error
        }
      });
    } catch (error) {
      fs.rmSync(tmpDir, { force: true, recursive: true });
      throw error;
    }
  }

  @Get('/:id')
  async getOneByIdOrPathname(@Param('id') id: string, @Req() req?: any) {
    const data = /^\d+$/.test(String(id))
      ? await this.articleProvider.getById(id, 'admin')
      : await this.articleProvider.getByIdOrPathname(id, 'admin');
    requireEditor(req, data);
    return {
      statusCode: 200,
      data,
    };
  }

  @Put('/:id')
  async update(@Param('id') id: number, @Body() updateDto: UpdateArticleDto, @Req() req?: any) {
    rejectDemoWrite('演示站禁止修改文章！');
    const before = await this.articleProvider.getById(id, 'admin');
    requireEditor(req, before);
    const result = await this.pipelineProvider.dispatchEvent('beforeUpdateArticle', updateDto);
    if (result.length > 0) {
      const lastResult = result[result.length - 1];
      const lastOuput = lastResult.output;
      if (lastOuput) {
        updateDto = lastOuput;
      }
    }
    assertArticleHasPassword(updateDto, before);
    if (
      before &&
      this.revisionProvider &&
      (updateDto.content !== undefined || updateDto.title !== undefined)
    ) {
      await this.revisionProvider
        .createSnapshot({
          targetType: 'article',
          targetId: Number(id),
          title: before.title,
          content: before.content,
          category: before.category,
          tags: before.tags,
          summary: '编辑更新前自动快照',
          author: before.author,
        })
        .catch(() => {});
    }
    const data = await this.articleProvider.updateById(id, editFields(req, updateDto));
    this.isrProvider.activeAll('更新文章触发增量渲染！', undefined, {
      postId: id,
      previousPathname: before?.pathname,
    });
    const updatedArticle = await this.articleProvider.getById(id, 'admin');
    this.pipelineProvider.dispatchEvent('afterUpdateArticle', updatedArticle);
    this.pluginProvider?.runHook('afterUpdateArticle', { article: updatedArticle }).catch(() => {});
    return {
      statusCode: 200,
      data,
    };
  }

  @Post()
  async create(@Req() req: any, @Body() createDto: CreateArticleDto) {
    rejectDemoWrite('演示站禁止创建文章！');
    const author = req?.user?.nickname || undefined;
    if (!createDto.author) {
      createDto.author = author;
    }
    const result = await this.pipelineProvider.dispatchEvent('beforeUpdateArticle', createDto);
    if (result.length > 0) {
      const lastResult = result[result.length - 1];
      const lastOuput = lastResult.output;
      if (lastOuput) {
        createDto = lastOuput;
      }
    }
    assertArticleHasPassword(createDto, null);
    const data = await this.articleProvider.create(editFields(req, createDto, true));
    this.isrProvider.activeAll('创建文章触发增量渲染！', undefined, {
      postId: data.id,
    });
    this.pipelineProvider.dispatchEvent('afterUpdateArticle', data);
    this.pluginProvider?.articlePublished(data);
    return {
      statusCode: 200,
      data,
    };
  }
  @Post('searchByLink')
  async searchArtcilesByLink(@Body() searchDto: { link: string }, @Req() req?: any) {
    const data = await this.articleProvider.searchArticlesByLink(
      searchDto?.link || '',
      editorKey(req),
    );
    return {
      statusCode: 200,
      data,
    };
  }
  @Delete('/:id')
  async delete(@Param('id') id: number, @Req() req?: any) {
    rejectDemoWrite('演示站禁止删除文章！');
    const toDeleteArticle = await this.articleProvider.getById(id, 'admin');
    requireEditor(req, toDeleteArticle);
    this.pipelineProvider.dispatchEvent('deleteArticle', toDeleteArticle);

    const data = await this.articleProvider.deleteById(id);
    this.isrProvider.activeAll('删除文章触发增量渲染！', undefined, {
      postId: id,
      previousPathname: toDeleteArticle?.pathname,
    });
    return {
      statusCode: 200,
      data,
    };
  }
}