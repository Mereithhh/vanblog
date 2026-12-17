import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { MetaProvider } from '../meta/meta.provider';
import { UserProvider } from '../user/user.provider';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly userProvider: UserProvider,
    private readonly metaProvider: MetaProvider,
  ) {
    super({
      // 支持 VanBlog 传统 token 头和标准 Authorization: Bearer 头（供 MCP / 外部客户端使用）
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromHeader('token'),
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      // 从 initJwtSecret 获取 jwt 密钥
      secretOrKey: global.jwtSecret,
    });
  }

  async validate(payload: any): Promise<any> {
    //payload：jwt-passport认证jwt通过后解码的结果
    // 权限需要在库里查最新的，不然用老的 token 解码获得权限还是可以用。
    const moreDto = { ...payload };
    if (payload.sub != 0) {
      const user = await this.userProvider.getCollaboratorById(payload.sub);
      if (!user || !user._id || user.name !== payload.username) return false;
      moreDto.accountKey = String(user._id);
      moreDto.permissions = user.permissions;
      moreDto.nickname = user.nickname;
    } else {
      const user = await this.userProvider.getUser();
      const siteInfo = await this.metaProvider.getSiteInfo();
      const authorName = siteInfo.author;
      moreDto.nickname = authorName || user.nickname;
    }
    return { name: payload.username, id: payload.sub, ...moreDto };
  }
}
