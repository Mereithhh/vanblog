import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Req,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MomentDocument } from 'src/scheme/moment.schema';
import { CommentProvider } from 'src/provider/comment/comment.provider';
import { ArticleProvider } from 'src/provider/article/article.provider';
import { CustomPageProvider, rootKind } from 'src/provider/customPage/customPage.provider';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { rejectDemoWrite } from 'src/utils/demo';

@Controller('api')
export class ReadingController {
  constructor(
    @InjectModel('Moment') private moments: Model<MomentDocument>,
    private articles: ArticleProvider,
    private pages: CustomPageProvider,
    private comments: CommentProvider,
  ) {}
  @Get('public/reading')
  async reading() {
    return { statusCode: 200, data: await this.articles.readingIndex() };
  }
  @Get('public/reading/comments')
  async recentComments() {
    const paths = await this.articles.publicDiscussionPaths();
    const comments = await this.comments.getRecentComments(5, paths);
    return {
      statusCode: 200,
      data: comments
        .filter((c) => paths.has(c.url))
        .map((c) => ({
          id: c.id,
          nick: c.nick,
          url: paths.get(c.url),
          rawComment: c.rawComment.slice(0, 72),
        })),
    };
  }
  @Get('public/short-page/:slug')
  async shortPage(@Param('slug') slug: string) {
    const kind = rootKind('/' + slug);
    if (!kind) throw new NotFoundException();
    const page = await this.pages.getCustomPageByPath('/' + slug);
    if (page?.shortUrl !== true || page.type !== 'file') throw new NotFoundException();
    return { kind, content: page.html };
  }
  @Get('public/moments')
  async timeline() {
    return {
      statusCode: 200,
      data: await this.moments
        .find({ hidden: false }, { _id: 0, id: 1, content: 1, createdAt: 1, author: 1 })
        .sort({ createdAt: -1 })
        .limit(100)
        .exec(),
    };
  }
  @UseGuards(...AdminGuard)
  @Get('admin/moments')
  async list() {
    return { statusCode: 200, data: await this.moments.find({}).sort({ createdAt: -1 }).exec() };
  }
  @UseGuards(...AdminGuard)
  @Post('admin/moments')
  async post(@Req() req: any, @Body() body: any) {
    rejectDemoWrite();
    if (typeof body?.content !== 'string' || !body.content.trim() || body.content.length > 2000)
      throw new BadRequestException();
    const content = body.content.trim();
    const [last] = await this.moments.find({}).sort({ id: -1 }).limit(1).exec();
    const data = await this.moments.create({
      id: (last?.id || 0) + 1,
      content,
      author: req.user.nickname || req.user.name,
      hidden: false,
    });
    return { statusCode: 200, data };
  }
  @UseGuards(...AdminGuard)
  @Delete('admin/moments/:id')
  async remove(@Param('id') id: string) {
    rejectDemoWrite();
    await this.moments.deleteOne({ id: Number(id) });
    return { statusCode: 200 };
  }
}
