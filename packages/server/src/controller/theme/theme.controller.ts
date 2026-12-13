import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { ThemeProvider } from 'src/provider/theme/theme.provider';
import { config } from 'src/config';

@ApiTags('theme')
@Controller('/api/public/theme')
export class PublicThemeController {
  constructor(private readonly themeProvider: ThemeProvider) {}

  @Get('active')
  async getActive() {
    const data = await this.themeProvider.getPublicActiveThemePayload();
    return { statusCode: 200, data };
  }
}

@ApiTags('admin-theme')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/theme')
export class AdminThemeController {
  constructor(private readonly themeProvider: ThemeProvider) {}

  @Get()
  async list() {
    const data = await this.themeProvider.listThemes();
    return { statusCode: 200, data };
  }

  @Post()
  async create(@Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.themeProvider.createCustomTheme(body);
    return { statusCode: 200, data };
  }

  @Post('import')
  async importPkg(@Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.themeProvider.importThemePackage(body);
    return { statusCode: 200, data };
  }

  @Get(':themeId/export')
  async exportPkg(@Param('themeId') themeId: string) {
    const data = await this.themeProvider.exportThemePackage(themeId);
    return { statusCode: 200, data };
  }

  @Post(':themeId/activate')
  async activate(@Param('themeId') themeId: string) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.themeProvider.activateTheme(themeId);
    return { statusCode: 200, data };
  }

  @Put(':themeId')
  async update(@Param('themeId') themeId: string, @Body() body: any) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.themeProvider.updateTheme(themeId, body);
    return { statusCode: 200, data };
  }

  @Delete(':themeId')
  async remove(@Param('themeId') themeId: string) {
    if (config.demo && config.demo == 'true') {
      return { statusCode: 401, message: '演示站禁止修改此项！' };
    }
    const data = await this.themeProvider.deleteTheme(themeId);
    return { statusCode: 200, data };
  }
}
