import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { RevisionProvider } from 'src/provider/revision/revision.provider';
import { ISRProvider } from 'src/provider/isr/isr.provider';
import { config } from 'src/config';

@ApiTags('admin-revision')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/revision')
export class RevisionController {
  constructor(
    private readonly revisionProvider: RevisionProvider,
    private readonly isrProvider: ISRProvider,
  ) {}

  @Get()
  async list(
    @Query('targetType') targetType: 'article' | 'draft' = 'article',
    @Query('targetId') targetId: string,
  ) {
    const data = await this.revisionProvider.listRevisions(targetType, Number(targetId));
    return { statusCode: 200, data };
  }

  @Post()
  async create(@Body() body: any) {
    const data = await this.revisionProvider.createSnapshot({
      targetType: body?.targetType === 'draft' ? 'draft' : 'article',
      targetId: Number(body?.targetId),
      title: body?.title || '',
      content: body?.content || '',
      category: body?.category || '',
      tags: Array.isArray(body?.tags) ? body.tags : [],
      summary: body?.summary || '手动保存快照',
      author: body?.author || '',
    });
    return { statusCode: 200, data };
  }

  @Post(':id/restore')
  async restore(@Param('id') id: string) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.revisionProvider.restoreRevision(Number(id));
    this.isrProvider.activeAll('恢复历史版本触发增量渲染');
    return { statusCode: 200, data };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.revisionProvider.deleteRevision(Number(id));
    return { statusCode: 200, data };
  }
}
