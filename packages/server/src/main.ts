import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { MetaProvider } from './provider/meta/meta.provider';

import { NestExpressApplication } from '@nestjs/platform-express';
import { config as globalConfig } from './config/index';
import { checkOrCreate } from './utils/checkFolder';
import * as path from 'path';
import { ISRProvider } from './provider/isr/isr.provider';
import { WalineProvider } from './provider/waline/waline.provider';
import { CommentProvider } from './provider/comment/comment.provider';
import { ThemeProvider } from './provider/theme/theme.provider';
import { PluginProvider } from './provider/plugin/plugin.provider';
import { InitProvider } from './provider/init/init.provider';
import { json } from 'express';
import { UserProvider } from './provider/user/user.provider';
import { SettingProvider } from './provider/setting/setting.provider';
import { WebsiteProvider } from './provider/website/website.provider';
import { initJwt } from './utils/initJwt';
import { DEFAULT_SERVER_PORT, getListenTarget } from './utils/listenHost';
import { applyStaticFileHeaders, guardUploadStatic } from './utils/staticServe';
import { xmlPreview } from './utils/xmlPreview';
import { detectAndApplyDatabaseDriver } from './database/config';

async function bootstrap() {
  const dbCfg = await detectAndApplyDatabaseDriver();
  console.log(
    dbCfg.driver === 'sqlite'
      ? `[VanBlog] 使用嵌入式 SQLite 数据库 (Drizzle ORM): ${dbCfg.sqlitePath}`
      : `[VanBlog] 使用 MongoDB 数据库`,
  );

  // Lazy-load AppModule after database driver detection has finalized env vars.
  const { AppModule } = await import('./app.module');

  const jwtSecret = await initJwt();
  global.jwtSecret = jwtSecret;
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(json({ limit: '50mb' }));

  // 查看文件夹是否存在 并创建.
  checkOrCreate(globalConfig.codeRunnerPath);
  checkOrCreate(globalConfig.staticPath);
  checkOrCreate(path.join(globalConfig.staticPath, 'img'));
  checkOrCreate(path.join(globalConfig.staticPath, 'tmp'));
  checkOrCreate(path.join(globalConfig.staticPath, 'export'));
  checkOrCreate(path.join(globalConfig.staticPath, 'backups'));
  checkOrCreate(path.join(globalConfig.staticPath, 'customPage'));
  checkOrCreate(path.join(globalConfig.staticPath, 'rss'));
  checkOrCreate(path.join(globalConfig.staticPath, 'sitemap'));

  // Defense in depth:
  // 1. guardUploadStatic normalizes both originalUrl and mounted url and blocks private/dot paths;
  // 2. applyStaticFileHeaders refuses to emit bytes if a resolved file path touches backups/export/.attachments.
  // Keeping staticPath mounted preserves existing public root assets (e.g. /static/demo-v1-notice.js).
  app.use('/static', guardUploadStatic);
  app.useStaticAssets(globalConfig.staticPath, {
    prefix: '/static/',
    dotfiles: 'ignore',
    setHeaders: applyStaticFileHeaders,
  });

  app.use(xmlPreview(globalConfig.staticPath));
  // rss
  app.useStaticAssets(path.join(globalConfig.staticPath, 'rss'), {
    prefix: '/rss/',
  });

  // sitemap
  app.useStaticAssets(path.join(globalConfig.staticPath, 'sitemap'), {
    prefix: '/sitemap/',
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('VanBlog API Reference')
    .setDescription('API Token 请在后台设置页面获取，请添加到请求头的 token 或 Authorization: Bearer 字段中进行鉴权。')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('swagger', app, document);

  const { port, host } = getListenTarget(DEFAULT_SERVER_PORT, globalConfig.serverHost);
  if (host) {
    await app.listen(port, host);
  } else {
    await app.listen(port);
  }

  const websiteProvider = app.get(WebsiteProvider);
  websiteProvider.init();

  const themeProvider = app.get(ThemeProvider);
  const pluginProvider = app.get(PluginProvider);
  await themeProvider.ensureBuiltinThemes().catch(() => {});
  await pluginProvider.ensureBuiltinPlugins().catch(() => {});

  const initProvider = app.get(InitProvider);
  initProvider.initVersion();
  initProvider.initRestoreKey();
  if (await initProvider.checkHasInited()) {
    await initProvider.washStaticSetting();
    await initProvider.washCustomPage();
    await initProvider.washCategory();
    const userProvider = app.get(UserProvider);
    userProvider.washUserWithSalt();
    const settingProvider = app.get(SettingProvider);
    settingProvider.washDefaultMenu();
    const metaProvider = app.get(MetaProvider);
    metaProvider.updateTotalWords('首次启动');

    // Built-in comment engine ready; in MongoDB mode auto-migrate legacy Waline comments once if any exist.
    const walineProvider = app.get(WalineProvider);
    await walineProvider.init();
    if (dbCfg.driver === 'mongodb') {
      const commentProvider = app.get(CommentProvider);
      commentProvider.migrateFromLegacyWaline().catch(() => {});
    }

    process.on('SIGINT', async () => {
      await walineProvider.stop();
      await websiteProvider.stop();
      await app.close();
      console.log('检测到关闭信号，优雅退出！');
      process.exit();
    });
    const isrProvider = app.get(ISRProvider);
    isrProvider.activeAll('首次启动触发全量渲染！', 1000, {
      forceActice: true,
    });
  }
  setTimeout(() => {
    console.log(host ? `应用已启动，端口: ${port}，监听: ${host}` : `应用已启动，端口: ${port}`);
    console.log('API 端点地址: http://<domain>/api');
    console.log('MCP 端点地址: http://<domain>/api/mcp');
    console.log('swagger 地址: http://<domain>/swagger');
    console.log('项目主页: https://vanblog.mereith.com');
    console.log('开源地址: https://github.com/Mereithhh/vanblog');
  }, 3000);
}
bootstrap();
