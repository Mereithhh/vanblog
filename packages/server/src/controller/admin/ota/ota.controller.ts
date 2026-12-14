import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { OtaProvider, OtaSettings } from 'src/provider/ota/ota.provider';
import { OtaRegionMode } from 'src/provider/ota/ota.crypto';

@ApiTags('admin-ota')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/ota')
export class OtaController {
  constructor(private readonly otaProvider: OtaProvider) {}

  @Get('status')
  async getStatus() {
    const data = await this.otaProvider.getStatus();
    return { statusCode: 200, data };
  }

  @Put('settings')
  async updateSettings(@Body() body: Partial<OtaSettings>) {
    const data = await this.otaProvider.updateSettings(body || {});
    return { statusCode: 200, data };
  }

  @Post('check')
  async check(@Body() body?: Partial<OtaSettings>) {
    const data = await this.otaProvider.checkForUpdate(body);
    return { statusCode: 200, data };
  }

  @Post('apply')
  async apply(@Body() body?: { force?: boolean; region?: OtaRegionMode }) {
    const data = await this.otaProvider.applyUpdate(body);
    return { statusCode: 200, data };
  }

  @Post('rollback')
  async rollback(@Body() body?: { target?: string }) {
    const data = await this.otaProvider.rollback(body?.target);
    return { statusCode: 200, data };
  }
}
