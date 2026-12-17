import { isDemoSite, rejectDemoWrite } from 'src/utils/demo';
import { webhookSettingsForAdmin } from 'src/utils/notificationWebhook';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { PluginHookName, PluginProvider, publicPluginConfig } from 'src/provider/plugin/plugin.provider';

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

  private forAdmin(plugin: Awaited<ReturnType<PluginProvider['getPlugin']>>) {
    if (isDemoSite()) return { ...plugin.toObject(), config: publicPluginConfig(plugin) };
    if (plugin.pluginId !== 'vanblog-webhook-notifier') return plugin;
    return { ...plugin.toObject(), config: webhookSettingsForAdmin(plugin.config) };
  }

  @Get()
  async list() {
    const plugins = await this.pluginProvider.listPlugins();
    const data = plugins.map((p) => this.forAdmin(p));
    return { statusCode: 200, data };
  }

  @Post()
  async install(@Body() body: any) {
    rejectDemoWrite();
    const data = await this.pluginProvider.installCustomPlugin(body);
    return { statusCode: 200, data };
  }

  @Put(':pluginId')
  async update(@Param('pluginId') pluginId: string, @Body() body: any) {
    rejectDemoWrite();
    const data = await this.pluginProvider.updatePlugin(pluginId, body);
    return { statusCode: 200, data: this.forAdmin(data) };
  }

  @Post(':pluginId/test')
  async testHook(
    @Param('pluginId') pluginId: string,
    @Body() body: { hook?: PluginHookName; payload?: any },
  ) {
    rejectDemoWrite('演示站禁止测试插件');
    const plugin = await this.pluginProvider.getPlugin(pluginId);
    if (!plugin) {
      return { statusCode: 404, message: '插件不存在' };
    }
    if (!plugin.enabled) throw new BadRequestException('请先启用插件');
    const notifier = pluginId === 'vanblog-webhook-notifier';
    const defaultHook =
      notifier && plugin.config?.notifyOnArticle === false
        ? 'afterComment'
        : plugin.manifest?.hooks?.[0];
    const hook = body?.hook || defaultHook || 'afterCreateArticle';
    let payload = body?.payload || { test: true };
    if (notifier) {
      payload =
        hook === 'afterComment'
          ? {
              test: true,
              comment: {
                id: 0,
                nick: 'VanBlog',
                url: '/',
                content: '评论通知测试',
                status: 'approved',
              },
            }
          : { test: true, article: { id: 0, title: 'VanBlog 文章通知测试' } };
    }
    const data = await this.pluginProvider.runHook(hook, payload, plugin);
    if (notifier && !data[0]?.output?.sent) {
      throw new BadRequestException(data[0]?.error || '请保存 Webhook 地址，并开启对应的通知事件');
    }
    return { statusCode: 200, data };
  }

  @Delete(':pluginId')
  async remove(@Param('pluginId') pluginId: string) {
    rejectDemoWrite();
    const data = await this.pluginProvider.deletePlugin(pluginId);
    return { statusCode: 200, data };
  }
}
