import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { PluginHookName, PluginProvider } from 'src/provider/plugin/plugin.provider';
import { config } from 'src/config';

@ApiTags('plugin')
@Controller('/api/public/plugins')
export class PublicPluginController {
  constructor(private readonly pluginProvider: PluginProvider) {}

  @Get('slots')
  async getSlots() {
    const data = await this.pluginProvider.getPublicFrontendSlots();
    return { statusCode: 200, data };
  }
}

@ApiTags('admin-plugin')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/plugin')
export class AdminPluginController {
  constructor(private readonly pluginProvider: PluginProvider) {}

  @Get()
  async list() {
    const data = await this.pluginProvider.listPlugins();
    return { statusCode: 200, data };
  }

  @Post()
  async install(@Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.pluginProvider.installCustomPlugin(body);
    return { statusCode: 200, data };
  }

  @Put(':pluginId')
  async update(@Param('pluginId') pluginId: string, @Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.pluginProvider.updatePlugin(pluginId, body);
    return { statusCode: 200, data };
  }

  @Post(':pluginId/test')
  async testHook(@Param('pluginId') pluginId: string, @Body() body: { hook?: PluginHookName; payload?: any }) {
    const plugin = await this.pluginProvider.getPlugin(pluginId);
    if (!plugin) {
      return { statusCode: 404, message: '插件不存在' };
    }
    const hook = body?.hook || plugin.manifest?.hooks?.[0] || 'afterCreateArticle';
    const data = await this.pluginProvider.runHook(hook, body?.payload || { test: true });
    return { statusCode: 200, data };
  }

  @Delete(':pluginId')
  async remove(@Param('pluginId') pluginId: string) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.pluginProvider.deletePlugin(pluginId);
    return { statusCode: 200, data };
  }
}
