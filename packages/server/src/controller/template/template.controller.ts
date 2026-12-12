import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { TemplateProvider } from 'src/provider/template/template.provider';
import { config } from 'src/config';

@ApiTags('admin-template')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/template')
export class TemplateController {
  constructor(private readonly templateProvider: TemplateProvider) {}

  @Get()
  async list() {
    const data = await this.templateProvider.list();
    return { statusCode: 200, data };
  }

  @Post()
  async create(@Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.templateProvider.create(body);
    return { statusCode: 200, data };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.templateProvider.update(Number(id), body);
    return { statusCode: 200, data };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.templateProvider.remove(Number(id));
    return { statusCode: 200, data };
  }
}
