import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CommentProvider } from 'src/provider/comment/comment.provider';
import { hashVisitorIdentity, renderCommentMarkdown } from 'src/provider/comment/comment.utils';
import { pickClientIp } from 'src/provider/log/utils';

@ApiTags('comment')
@Controller(['/api/comment', '/comment'])
export class PublicCommentController {
  constructor(private readonly commentProvider: CommentProvider) {}

  private getVisitorInfo(req: Request, auth?: string, token?: string) {
    const ip = pickClientIp(req) || req.ip || '';
    const ua = String(req.headers['user-agent'] || '');
    const authUser = this.commentProvider.verifyAuthHeader(auth, token);
    const visitorKey = hashVisitorIdentity(ip, ua, authUser?.userId);
    return { ip, ua, authUser, visitorKey };
  }

  @Get('config')
  async getConfig() {
    const data = await this.commentProvider.getPublicCommentConfig();
    return { statusCode: 200, data };
  }

  @Post('preview')
  preview(@Body('comment') comment: string) {
    if (typeof comment !== 'string' || comment.length > 65536) {
      throw new BadRequestException('Invalid comment');
    }
    return { statusCode: 200, data: renderCommentMarkdown(comment.trim()) };
  }

  @Get('reaction')
  async getReactions(
    @Query('url') url: string,
    @Req() req: Request,
    @Headers('authorization') auth?: string,
    @Headers('token') token?: string,
  ) {
    const { visitorKey } = this.getVisitorInfo(req, auth, token);
    const data = await this.commentProvider.getReactions(url || '/', visitorKey);
    return { statusCode: 200, data };
  }

  @Post('reaction')
  async toggleReaction(
    @Body() body: { url: string; index: number },
    @Req() req: Request,
    @Headers('authorization') auth?: string,
    @Headers('token') token?: string,
  ) {
    const { visitorKey } = this.getVisitorInfo(req, auth, token);
    const data = await this.commentProvider.toggleReaction(body?.url || '/', body?.index, visitorKey);
    return { statusCode: 200, data };
  }

  @Post('user/register')
  async register(@Body() body: { displayName: string; email: string; password: string; url?: string }) {
    const data = await this.commentProvider.registerCommentUser(body);
    return { statusCode: 200, data };
  }

  @Post('user/login')
  async login(@Body() body: { email: string; password: string }) {
    const data = await this.commentProvider.loginCommentUser(body);
    return { statusCode: 200, data };
  }

  @Get('user/me')
  async me(@Headers('authorization') auth?: string, @Headers('token') token?: string) {
    const user = this.commentProvider.verifyAuthHeader(auth, token);
    return { statusCode: 200, data: user };
  }

  /**
   * 100% Waline wire-compatible GET endpoint:
   * - ?type=count&url=/post/1,/post/2 -> { errno: 0, data: [count1, count2] }
   * - ?type=recent&count=10 -> { errno: 0, data: [...] }
   * - ?path=/post/1&page=1&pageSize=10&sortBy=insertedAt_desc -> { errno: 0, data: { ... } }
   */
  @Get()
  async queryComments(
    @Query('type') type: string,
    @Query('url') urlParam: string,
    @Query('path') pathParam: string,
    @Query('count') count: string,
    @Query('page') page: string,
    @Query('pageSize') pageSize: string,
    @Query('sortBy') sortBy: string,
    @Req() req: Request,
    @Headers('authorization') auth?: string,
    @Headers('token') token?: string,
  ) {
    if (type === 'count') {
      const urls = String(urlParam || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const counts = await this.commentProvider.getCommentCounts(urls);
      return { errno: 0, errmsg: '', statusCode: 200, data: counts };
    }
    if (type === 'recent') {
      const items = await this.commentProvider.getRecentComments(Number(count) || 10);
      return { errno: 0, errmsg: '', statusCode: 200, data: items };
    }
    const { visitorKey } = this.getVisitorInfo(req, auth, token);
    const result = await this.commentProvider.listPublicComments({
      path: pathParam || urlParam || '/',
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 10,
      sortBy: sortBy || 'insertedAt_desc',
      visitorKey,
    });
    return {
      errno: 0,
      errmsg: '',
      statusCode: 200,
      ...result,
    };
  }

  @Post()
  async createComment(
    @Body() body: any,
    @Req() req: Request,
    @Headers('authorization') auth?: string,
    @Headers('token') token?: string,
  ) {
    const { ip, ua, authUser } = this.getVisitorInfo(req, auth, token);
    const created = await this.commentProvider.createComment(
      {
        url: body?.url || '/',
        comment: body?.comment || '',
        nick: body?.nick,
        mail: body?.mail,
        link: body?.link,
        pid: body?.pid ? Number(body.pid) : undefined,
        rid: body?.rid ? Number(body.rid) : undefined,
      },
      { ip, ua, authUser },
    );
    return {
      errno: 0,
      errmsg: '',
      statusCode: 200,
      data: created,
    };
  }

  @Put(':id')
  async likeComment(
    @Param('id') id: string,
    @Body() body: { like?: boolean },
    @Req() req: Request,
    @Headers('authorization') auth?: string,
    @Headers('token') token?: string,
  ) {
    const { visitorKey } = this.getVisitorInfo(req, auth, token);
    const data = await this.commentProvider.toggleLike(Number(id), visitorKey, body?.like);
    return {
      errno: 0,
      errmsg: '',
      statusCode: 200,
      data,
    };
  }
}
