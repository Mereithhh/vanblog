import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { ArticleProvider } from './provider/article/article.provider';
import { CategoryProvider } from './provider/category/category.provider';
import { DraftProvider } from './provider/draft/draft.provider';
import { MetaProvider } from './provider/meta/meta.provider';
import { TagProvider } from './provider/tag/tag.provider';
import { PublicController } from './controller/public/public.controller';
import { RobotsController } from './controller/public/robots.controller';
import { GeoController } from './controller/public/geo.controller';
import { AboutMetaController } from './controller/admin/about/about.meta.controller';
import { LinkMetaController } from './controller/admin/link/link.meta.controller';
import { RewardMetaController } from './controller/admin/reward/reward.meta.controller';
import { SiteMetaController } from './controller/admin/site/site.meta.controller';
import { SocialMetaController } from './controller/admin/social/social.meta.controller';
import { TagController } from './controller/admin/tag/tag.controller';
import { ArticleController } from './controller/admin/article/article.controller';
import { DraftController } from './controller/admin/draft/draft.controller';
import { CategoryController } from './controller/admin/category/category.controller';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './controller/admin/auth/auth.controller';
import { UserProvider } from './provider/user/user.provider';
import { AuthProvider } from './provider/auth/auth.provider';
import { TwoFactorProvider } from './provider/auth/twoFactor.provider';
import { PasskeyProvider } from './provider/auth/passkey.provider';
import { LocalStrategy } from './provider/auth/local.strategy';
import { JwtStrategy } from './provider/auth/jwt.strategy';
import { InitController } from './controller/admin/init/init.controller';
import { InitProvider } from './provider/init/init.provider';
import { InitMiddleware } from './provider/auth/init.middleware';
import { NoStoreCacheMiddleware } from './provider/cache/no-store.middleware';
import { BackupController } from './controller/admin/backup/backup.controller';
import { MenuMetaController } from './controller/admin/menu/menu.meta.controller';
import { ScheduleModule } from '@nestjs/schedule';
import { ViewerProvider } from './provider/viewer/viewer.provider';
import { VisitProvider } from './provider/visit/visit.provider';
import { MetaController } from './controller/admin/meta/meta.controller';
import { AnalysisController } from './controller/admin/analysis/analysis.controller';
import { AnalysisProvider } from './provider/analysis/analysis.provider';
import { SettingProvider } from './provider/setting/setting.provider';
import { StaticProvider } from './provider/static/static.provider';
import { ImgController } from './controller/admin/img/img.controller';
import { LocalProvider } from './provider/static/local.provider';
import { SettingController } from './controller/admin/setting/setting.controller';
import { PicgoProvider } from './provider/static/picgo.provider';
import { S3Provider } from './provider/static/s3.provider';
import { ViewerTask } from './schedule/viewer.task';
import { GithubNotesTask } from './schedule/github-notes.task';
import { GithubNotesController } from './controller/github-notes.controller';
import { BackupTask } from './schedule/backup.task';
import { CaddyController } from './controller/admin/caddy/caddy.controller';
import { CaddyProvider } from './provider/caddy/caddy.provider';
import { LogProvider } from './provider/log/log.provider';
import { LogController } from './controller/admin/log/log.controller';
import { ISRProvider } from './provider/isr/isr.provider';
import { WalineProvider } from './provider/waline/waline.provider';
import { CacheProvider } from './provider/cache/cache.provider';
import { LoginGuard } from './provider/auth/login.guard';
import { AccessGuard } from './provider/access/access.guard';
import { CollaboratorController } from './controller/admin/collaborator/collaborator.controller';
import { ISRController } from './controller/admin/isr/isr.controller';
import { ISRTask } from './schedule/isr.task';
import { CustomPageProvider } from './provider/customPage/customPage.provider';
import { CustomPageController } from './controller/admin/customPage/customPage.controller';
import { RssProvider } from './provider/rss/rss.provider';
import { MarkdownProvider } from './provider/markdown/markdown.provider';
import { SiteMapProvider } from './provider/sitemap/sitemap.provider';
import { TokenProvider } from './provider/token/token.provider';
import { TokenGuard } from './provider/auth/token.guard';
import { WebsiteProvider } from './provider/website/website.provider';
import {
  PublicCustomPageController,
  PublicOldCustomPageRedirectController,
} from './controller/customPage/customPage.controller';
import { PipelineProvider } from './provider/pipeline/pipeline.provider';
import { PipelineController } from './controller/admin/pipeline/pipeline.controller';
import { TokenController } from './controller/admin/token/token.controller';
import { CommentProvider } from './provider/comment/comment.provider';
import { PublicCommentController } from './controller/comment/public.comment.controller';
import { AdminCommentController } from './controller/comment/admin.comment.controller';
import { ThemeProvider } from './provider/theme/theme.provider';
import { AdminThemeController, PublicThemeController } from './controller/theme/theme.controller';
import { AdminCmsController, PublicCmsController } from './controller/cms/cms.controller';
import { PluginProvider } from './provider/plugin/plugin.provider';
import { AdminPluginController, PublicPluginController } from './controller/plugin/plugin.controller';
import { AiProvider } from './provider/ai/ai.provider';
import { AgentHarnessProvider } from './provider/ai/agent.harness';
import { AgentSessionProvider } from './provider/ai/agent-session.provider';
import { CommunityController } from './controller/ai/community.controller';
import { AiController } from './controller/ai/ai.controller';
import { OtaProvider } from './provider/ota/ota.provider';
import { OtaController } from './controller/admin/ota/ota.controller';
import { RevisionProvider } from './provider/revision/revision.provider';
import { RevisionController } from './controller/revision/revision.controller';
import { TemplateProvider } from './provider/template/template.provider';
import { TemplateController } from './controller/template/template.controller';
import { McpProvider } from './provider/mcp/mcp.provider';
import { AttachmentsController } from './controller/attachments.controller';
import { ReadingController } from './controller/reading.controller';
import { McpController } from './controller/mcp/mcp.controller';
import { initJwt } from './utils/initJwt';

@Module({
  imports: [
    DatabaseModule.forRoot(),
    JwtModule.registerAsync({
      useFactory: async () => {
        return {
          secret: await initJwt(),
          signOptions: {
            expiresIn: 3600 * 24 * 7,
          },
        };
      },
    }),
    ScheduleModule.forRoot(),
  ],
  controllers: [
    AppController,
    RobotsController,
    GeoController,
    PublicController,
    PublicCommentController,
    AdminCommentController,
    PublicThemeController,
    AdminThemeController,
    PublicCmsController,
    AdminCmsController,
    PublicPluginController,
    AdminPluginController,
    CommunityController,
    AiController,
    OtaController,
    RevisionController,
    TemplateController,
    McpController,
    ReadingController,
    AttachmentsController,
    GithubNotesController,
    AboutMetaController,
    LinkMetaController,
    RewardMetaController,
    SiteMetaController,
    SocialMetaController,
    TagController,
    ArticleController,
    DraftController,
    CategoryController,
    AuthController,
    InitController,
    MenuMetaController,
    BackupController,
    MetaController,
    AnalysisController,
    SettingController,
    ImgController,
    CaddyController,
    LogController,
    CollaboratorController,
    ISRController,
    CustomPageController,
    PublicCustomPageController,
    PublicOldCustomPageRedirectController,
    PipelineController,
    TokenController,
  ],
  providers: [
    AppService,
    ArticleProvider,
    CategoryProvider,
    MetaProvider,
    DraftProvider,
    PicgoProvider,
    S3Provider,
    VisitProvider,
    TagProvider,
    UserProvider,
    AuthProvider,
    TwoFactorProvider,
    PasskeyProvider,
    LocalStrategy,
    JwtStrategy,
    InitProvider,
    AnalysisProvider,
    SettingProvider,
    StaticProvider,
    LocalProvider,
    ViewerProvider,
    ViewerTask,
    BackupTask,
    GithubNotesTask,
    CaddyProvider,
    LogProvider,
    ISRProvider,
    WalineProvider,
    CommentProvider,
    ThemeProvider,
    PluginProvider,
    AiProvider,
    AgentHarnessProvider,
    AgentSessionProvider,
    OtaProvider,
    RevisionProvider,
    TemplateProvider,
    McpProvider,
    CacheProvider,
    LoginGuard,
    AccessGuard,
    ISRTask,
    CustomPageProvider,
    RssProvider,
    MarkdownProvider,
    SiteMapProvider,
    TokenProvider,
    TokenGuard,
    WebsiteProvider,
    PipelineProvider,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(NoStoreCacheMiddleware).forRoutes({
      path: '*',
      method: RequestMethod.ALL,
    });
    consumer
      .apply(InitMiddleware)
      .exclude(
        { path: '/api/admin/img/upload', method: RequestMethod.POST },
        { path: '/api/admin/init/upload', method: RequestMethod.POST },
        { path: '/api/admin/caddy/ask', method: RequestMethod.GET },
        { path: '/robots.txt', method: RequestMethod.GET },
        { path: '/llms.txt', method: RequestMethod.GET },
        { path: '/llms-full.txt', method: RequestMethod.GET },
        { path: '/feed.json', method: RequestMethod.GET },
        { path: '/post/:slug', method: RequestMethod.GET },
        { path: '/api/public/article-md/:slug', method: RequestMethod.GET },
        { path: '/api/public/cms/manifest', method: RequestMethod.GET },
        { path: '/api/public/cms/export', method: RequestMethod.GET },
        { path: '/api/mcp', method: RequestMethod.GET },
      )
      .forRoutes({
        path: '*',
        method: RequestMethod.ALL,
      });
  }
}
