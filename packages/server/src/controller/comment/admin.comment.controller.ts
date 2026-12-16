import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { CommentProvider } from 'src/provider/comment/comment.provider';
import { SettingProvider } from 'src/provider/setting/setting.provider';
import { config } from 'src/config';
import { isTrue } from 'src/utils/isTrue';

@ApiTags('admin-comment')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/comment')
export class AdminCommentController {
  constructor(
    private readonly commentProvider: CommentProvider,
    private readonly settingProvider: SettingProvider,
  ) {}

  @Get()
  async list(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('url') url?: string,
  ) {
    const data = await this.commentProvider.listAdminComments({
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 20,
      status,
      keyword,
      url,
    });
    return { statusCode: 200, data };
  }

  @Get('setting')
  async getSetting() {
    const data = await this.settingProvider.getWalineSetting();
    return { statusCode: 200, data };
  }

  @Put('setting')
  async updateSetting(@Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.settingProvider.updateWalineSetting(body);
    return { statusCode: 200, data };
  }

  @Post('setting/test')
  async testNotification(@Body() body: { channel: 'smtp' | 'webhook' }) {
    if (isTrue(config.demo)) throw new ForbiddenException('演示站禁止发送测试通知');
    await this.commentProvider.testNotification(body?.channel);
    return { statusCode: 200, data: { sent: true } };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.commentProvider.updateAdminComment(Number(id), body);
    return { statusCode: 200, data };
  }

  @Post(':id/reply')
  async reply(@Param('id') id: string, @Body() body: { comment: string }, @Req() req: Request) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.commentProvider.replyAsAdmin(Number(id), body?.comment || '', req.user);
    return { statusCode: 200, data };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.commentProvider.deleteComment(Number(id));
    return { statusCode: 200, data };
  }

  @Post('batch')
  async batch(@Body() body: { ids: number[]; action: 'approve' | 'waiting' | 'spam' | 'delete' }) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.commentProvider.batchOperate(body?.ids || [], body?.action);
    return { statusCode: 200, data };
  }

  @Post('import-waline')
  async importWaline(@Body() body: { payload: unknown; dryRun?: boolean }) {
    if (config.demo === 'true') return { statusCode: 403, message: '演示站禁止导入评论' };
    const data = await this.commentProvider.importWaline(body?.payload, body?.dryRun !== false);
    return { statusCode: 200, data };
  }

  @Post('migrate-waline')
  async migrateWaline() {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.commentProvider.migrateFromLegacyWaline();
    return { statusCode: 200, data };
  }
}
