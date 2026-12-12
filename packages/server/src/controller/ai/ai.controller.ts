import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { AiPolishAction, AiProvider } from 'src/provider/ai/ai.provider';
import { config } from 'src/config';

@ApiTags('admin-ai')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/ai')
export class AiController {
  constructor(private readonly aiProvider: AiProvider) {}

  @Get('setting')
  async getSetting() {
    const data = await this.aiProvider.getSetting(true);
    return { statusCode: 200, data };
  }

  @Put('setting')
  async updateSetting(@Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.aiProvider.updateSetting(body);
    return { statusCode: 200, data };
  }

  @Post('test')
  async test(@Body() body: any) {
    const data = await this.aiProvider.testConnection(body);
    return { statusCode: 200, data };
  }

  @Post('polish')
  async polish(
    @Body()
    body: {
      content: string;
      title?: string;
      action?: AiPolishAction;
      instruction?: string;
    },
  ) {
    const data = await this.aiProvider.polish(body);
    return { statusCode: 200, data };
  }
}
