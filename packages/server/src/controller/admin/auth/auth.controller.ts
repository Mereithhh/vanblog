import { rejectDemoWrite } from 'src/utils/demo';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Optional,
  Param,
  Patch,
  Post,
  Put,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags } from '@nestjs/swagger';
import { UpdateUserDto } from 'src/types/user.dto';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { AuthProvider } from 'src/provider/auth/auth.provider';
import { TwoFactorProvider } from 'src/provider/auth/twoFactor.provider';
import { PasskeyProvider } from 'src/provider/auth/passkey.provider';
import { LogProvider } from 'src/provider/log/log.provider';
import { UserProvider } from 'src/provider/user/user.provider';
import { LoginGuard } from 'src/provider/auth/login.guard';
import { TokenProvider } from 'src/provider/token/token.provider';
import { CacheProvider } from 'src/provider/cache/cache.provider';
import { InitProvider } from 'src/provider/init/init.provider';
import { PipelineProvider } from 'src/provider/pipeline/pipeline.provider';
import { MetaProvider } from 'src/provider/meta/meta.provider';
import { ApiToken } from 'src/provider/swagger/token';
import { resolveWebAuthnContext } from 'src/utils/webauthn';

@ApiTags('tag')
@Controller('/api/admin/auth/')
export class AuthController {
  constructor(
    private readonly authProvider: AuthProvider,
    private readonly userProvider: UserProvider,
    private readonly logProvider: LogProvider,
    private readonly tokenProvider: TokenProvider,
    private readonly cacheProvider: CacheProvider,
    private readonly initProvider: InitProvider,
    private readonly pipelineProvider: PipelineProvider,
    @Optional() private readonly twoFactorProvider?: TwoFactorProvider,
    @Optional() private readonly passkeyProvider?: PasskeyProvider,
    @Optional() private readonly metaProvider?: MetaProvider,
  ) {}

  private async getPasskeyContext(request: any) {
    let baseUrl = '';
    let siteName = 'VanBlog';
    try {
      const siteInfo = await this.metaProvider?.getSiteInfo();
      baseUrl = siteInfo?.baseUrl || '';
      if (siteInfo?.siteName) siteName = siteInfo.siteName;
    } catch {
      // ignore
    }
    try {
      const context = resolveWebAuthnContext(request?.headers || {}, baseUrl);
      return { context, siteName };
    } catch (err: any) {
      throw new BadRequestException(
        err?.message || '当前来源不支持 Passkey，请通过 HTTPS 或 localhost 访问',
      );
    }
  }

  @UseGuards(LoginGuard, AuthGuard('local'))
  @Post('/login')
  async login(@Request() request: any) {
    if (request?.user?.fail) {
      this.logProvider.login(request, false);
      throw new UnauthorizedException({
        statusCode: 401,
        message: '用户名或密码错误！',
      });
    }
    const rawUser = request?.user?._doc || request?.user;
    if (rawUser?.twoFactorEnabled && this.twoFactorProvider) {
      const challengeToken = this.twoFactorProvider.createLoginChallenge(rawUser.id);
      return {
        statusCode: 200,
        data: {
          requiresTwoFactor: true,
          challengeToken,
        },
      };
    }
    // 能到这里登陆就成功了
    this.logProvider.login(request, true);
    const data = await this.authProvider.login(request.user);
    this.pipelineProvider.dispatchEvent('login', data);
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(LoginGuard)
  @Post('/login/2fa')
  async loginWithTwoFactor(
    @Request() request: any,
    @Body() body: { challengeToken: string; code: string },
  ) {
    if (!this.twoFactorProvider) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: '两步验证服务未启用！',
      });
    }
    try {
      const user = await this.twoFactorProvider.verifyLoginChallenge(
        body?.challengeToken,
        body?.code,
      );
      this.logProvider.login(request, true);
      const data = await this.authProvider.login(user);
      this.pipelineProvider.dispatchEvent('login', data);
      return {
        statusCode: 200,
        data,
      };
    } catch (err) {
      this.logProvider.login(request, false);
      throw err;
    }
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Get('/2fa/status')
  async getTwoFactorStatus(@Request() request: any) {
    const data = await this.twoFactorProvider.getStatus(Number(request?.user?.id ?? 0));
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Post('/2fa/setup')
  async setupTwoFactor(@Request() request: any) {
    rejectDemoWrite('演示站禁止修改两步验证设置！');
    let issuer = 'VanBlog';
    try {
      const siteInfo = await this.metaProvider?.getSiteInfo();
      if (siteInfo?.siteName) {
        issuer = siteInfo.siteName;
      }
    } catch {
      // fallback to default issuer
    }
    const data = await this.twoFactorProvider.beginSetup(Number(request?.user?.id ?? 0), issuer);
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Post('/2fa/verify')
  async verifyTwoFactorSetup(@Request() request: any, @Body() body: { code: string }) {
    rejectDemoWrite('演示站禁止修改两步验证设置！');
    const data = await this.twoFactorProvider.confirmSetup(
      Number(request?.user?.id ?? 0),
      body?.code,
    );
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Post('/2fa/disable')
  async disableTwoFactor(
    @Request() request: any,
    @Body() body: { password: string; code: string },
  ) {
    rejectDemoWrite('演示站禁止修改两步验证设置！');
    const data = await this.twoFactorProvider.disable(
      Number(request?.user?.id ?? 0),
      body?.password,
      body?.code,
    );
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Post('/2fa/recovery-codes')
  async regenerateRecoveryCodes(
    @Request() request: any,
    @Body() body: { password: string; code: string },
  ) {
    rejectDemoWrite('演示站禁止修改两步验证设置！');
    const data = await this.twoFactorProvider.regenerateRecoveryCodes(
      Number(request?.user?.id ?? 0),
      body?.password,
      body?.code,
    );
    return {
      statusCode: 200,
      data,
    };
  }

  @Post('/passkey/login/options')
  async getPasskeyLoginOptions(@Request() request: any, @Body() body?: { username?: string }) {
    const { context } = await this.getPasskeyContext(request);
    const data = await this.passkeyProvider.createLoginOptions(body?.username, context);
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(LoginGuard)
  @Post('/passkey/login/verify')
  async verifyPasskeyLogin(@Request() request: any, @Body() body: any) {
    try {
      const user = await this.passkeyProvider.verifyLogin(body);
      this.logProvider.login(request, true);
      const data = await this.authProvider.login(user);
      this.pipelineProvider.dispatchEvent('login', data);
      return {
        statusCode: 200,
        data,
      };
    } catch (err) {
      this.logProvider.login(request, false);
      throw err;
    }
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Get('/passkey')
  async listPasskeys(@Request() request: any) {
    const data = await this.passkeyProvider.listPasskeys(Number(request?.user?.id ?? 0));
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Post('/passkey/register/options')
  async getPasskeyRegisterOptions(@Request() request: any) {
    rejectDemoWrite('演示站禁止管理 Passkey！');
    const { context, siteName } = await this.getPasskeyContext(request);
    const data = await this.passkeyProvider.createRegistrationOptions(
      Number(request?.user?.id ?? 0),
      context,
      siteName,
    );
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Post('/passkey/register/verify')
  async verifyPasskeyRegistration(@Request() request: any, @Body() body: any) {
    rejectDemoWrite('演示站禁止管理 Passkey！');
    const data = await this.passkeyProvider.verifyRegistration(
      Number(request?.user?.id ?? 0),
      body,
    );
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Patch('/passkey/:credentialId')
  async renamePasskey(
    @Request() request: any,
    @Param('credentialId') credentialId: string,
    @Body() body: { name: string },
  ) {
    rejectDemoWrite('演示站禁止管理 Passkey！');
    const data = await this.passkeyProvider.renamePasskey(
      Number(request?.user?.id ?? 0),
      credentialId,
      body?.name,
    );
    return {
      statusCode: 200,
      data,
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Delete('/passkey/:credentialId')
  async deletePasskey(@Request() request: any, @Param('credentialId') credentialId: string) {
    rejectDemoWrite('演示站禁止管理 Passkey！');
    const data = await this.passkeyProvider.deletePasskey(
      Number(request?.user?.id ?? 0),
      credentialId,
    );
    return {
      statusCode: 200,
      data,
    };
  }

  @Post('/logout')
  async logout(@Request() request: any) {
    const token = request.headers['token'];
    if (!token) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: '无登录凭证！',
      });
    }
    this.pipelineProvider.dispatchEvent('logout', {
      token,
    });
    await this.tokenProvider.disableToken(token);
    return {
      statusCode: 200,
      data: '登出成功！',
    };
  }

  @Post('/restore')
  async restore(
    @Request() request: Request,
    @Body() body: { key: string; name: string; password: string },
  ) {
    const token = body.key;
    const keyInCache = await this.cacheProvider.get('restoreKey');
    if (!token || token != keyInCache) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: '恢复密钥错误！',
      });
    }
    await this.userProvider.updateUser({
      name: body.name,
      password: body.password,
    });
    await this.userProvider.clearTwoFactor(0);
    await this.initProvider.initRestoreKey();
    setTimeout(() => {
      // 在前端清理 localStore 之后
      this.tokenProvider.disableAll();
    }, 1000);

    return {
      statusCode: 200,
      data: '重置成功！',
    };
  }

  @UseGuards(...AdminGuard)
  @ApiToken
  @Put()
  async updateUser(@Body() updateUserDto: UpdateUserDto) {
    rejectDemoWrite('演示站禁止修改账号密码！');
    const data = await this.userProvider.updateUser(updateUserDto);
    setTimeout(() => {
      // 在前端清理 localStore 之后
      this.tokenProvider.disableAll();
    }, 1000);
    return {
      statusCode: 200,
      data,
    };
  }
}
