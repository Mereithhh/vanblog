import { rejectDemoWrite } from 'src/utils/demo';
import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { TokenProvider } from 'src/provider/token/token.provider';
import { ApiToken } from 'src/provider/swagger/token';

@ApiTags('token')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/token/')
export class TokenController {
  constructor(private readonly tokenProvider: TokenProvider) {}

  @Get('')
  async getAllApiTokens() {
    const data = await this.tokenProvider.getAllAPIToken();
    return {
      statusCode: 200,
      data,
    };
  }

  @Post()
  async createApiToken(@Body() body: { name: string }) {
    rejectDemoWrite();
    const data = await this.tokenProvider.createAPIToken(body.name);
    return {
      statusCode: 200,
      data,
    };
  }

  @Delete('/:id')
  async deleteApiTokenByName(@Param('id') id: string) {
    rejectDemoWrite();
    const data = await this.tokenProvider.disableAPITokenById(id);
    return {
      statusCode: 200,
      data,
    };
  }
}
