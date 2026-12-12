import { DynamicModule, Global, Logger, Module, OnApplicationShutdown, Inject, Optional } from '@nestjs/common';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Article, ArticleSchema } from 'src/scheme/article.schema';
import { Draft, DraftSchema } from 'src/scheme/draft.schema';
import { Meta, MetaSchema } from 'src/scheme/meta.schema';
import { User, UserSchema } from 'src/scheme/user.schema';
import { Viewer, ViewerSchema } from 'src/scheme/viewer.schema';
import { Visit, VisitSchema } from 'src/scheme/visit.schema';
import { Setting, SettingSchema } from 'src/scheme/setting.schema';
import { Static, StaticSchema } from 'src/scheme/static.schema';
import { CustomPage, CustomPageSchema } from 'src/scheme/customPage.schema';
import { Token, TokenSchema } from 'src/scheme/token.schema';
import { Category, CategorySchema } from 'src/scheme/category.schema';
import { Pipeline, PipelineSchema } from 'src/scheme/pipeline.schema';
import { Comment, CommentSchema } from 'src/scheme/comment.schema';
import { CommentUser, CommentUserSchema } from 'src/scheme/commentUser.schema';
import { CommentReaction, CommentReactionSchema } from 'src/scheme/commentReaction.schema';
import { ArticleRevision, ArticleRevisionSchema } from 'src/scheme/articleRevision.schema';
import { Plugin, PluginSchema } from 'src/scheme/plugin.schema';
import { Theme, ThemeSchema } from 'src/scheme/theme.schema';
import { ArticleTemplate, ArticleTemplateSchema } from 'src/scheme/articleTemplate.schema';
import { Moment, MomentSchema } from 'src/scheme/moment.schema';
import { resolveDatabaseConfigSync, ResolvedDatabaseConfig } from './config';
export type { ResolvedDatabaseConfig };
import { createSqliteConnection, SqliteConnectionBundle } from './sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from './sqlite/mappings';
import { createSqliteModel } from './sqlite/model-adapter';

export const DATABASE_CONFIG_TOKEN = 'VANBLOG_DATABASE_CONFIG';
export const SQLITE_BUNDLE_TOKEN = 'VANBLOG_SQLITE_BUNDLE';
export const DRIZZLE_DB_TOKEN = 'VANBLOG_DRIZZLE_DB';

const MONGOOSE_MODELS = [
  { name: Article.name, schema: ArticleSchema },
  { name: Draft.name, schema: DraftSchema },
  { name: Meta.name, schema: MetaSchema },
  { name: User.name, schema: UserSchema },
  { name: Viewer.name, schema: ViewerSchema },
  { name: Visit.name, schema: VisitSchema },
  { name: Setting.name, schema: SettingSchema },
  { name: Static.name, schema: StaticSchema },
  { name: CustomPage.name, schema: CustomPageSchema },
  { name: Token.name, schema: TokenSchema },
  { name: Category.name, schema: CategorySchema },
  { name: Pipeline.name, schema: PipelineSchema },
  { name: Comment.name, schema: CommentSchema },
  { name: CommentUser.name, schema: CommentUserSchema },
  { name: CommentReaction.name, schema: CommentReactionSchema },
  { name: ArticleRevision.name, schema: ArticleRevisionSchema },
  { name: Plugin.name, schema: PluginSchema },
  { name: Theme.name, schema: ThemeSchema },
  { name: ArticleTemplate.name, schema: ArticleTemplateSchema },
  { name: Moment.name, schema: MomentSchema },
];

@Global()
@Module({})
export class DatabaseModule implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseModule.name);

  constructor(
    @Optional()
    @Inject(SQLITE_BUNDLE_TOKEN)
    private readonly sqliteBundle?: SqliteConnectionBundle,
  ) {}

  onApplicationShutdown() {
    if (this.sqliteBundle?.sqlite) {
      try {
        this.sqliteBundle.sqlite.close();
        this.logger.log('SQLite connection closed cleanly');
      } catch {
        // ignore close errors
      }
    }
  }

  static forRoot(override?: Partial<ResolvedDatabaseConfig>): DynamicModule {
    const resolved: ResolvedDatabaseConfig = {
      ...resolveDatabaseConfigSync(),
      ...(override || {}),
    };
    const logger = new Logger(DatabaseModule.name);

    if (resolved.driver === 'mongodb') {
      logger.log(`Database driver: MongoDB (${resolved.mongoUrl.replace(/\/\/[^@]+@/, '//***@')})`);
      return {
        module: DatabaseModule,
        imports: [
          MongooseModule.forRoot(resolved.mongoUrl, { autoIndex: true }),
          MongooseModule.forFeature(MONGOOSE_MODELS),
        ],
        providers: [
          { provide: DATABASE_CONFIG_TOKEN, useValue: resolved },
          { provide: SQLITE_BUNDLE_TOKEN, useValue: null },
          { provide: DRIZZLE_DB_TOKEN, useValue: null },
        ],
        exports: [
          MongooseModule,
          DATABASE_CONFIG_TOKEN,
          SQLITE_BUNDLE_TOKEN,
          DRIZZLE_DB_TOKEN,
        ],
      };
    }

    logger.log(`Database driver: SQLite via Drizzle ORM (${resolved.sqlitePath})`);
    const bundle = createSqliteConnection(resolved.sqlitePath);
    const modelProviders = SQLITE_TABLE_MAPPINGS.map((mapping) => ({
      provide: getModelToken(mapping.name),
      useValue: createSqliteModel(bundle.db, mapping),
    }));

    return {
      module: DatabaseModule,
      providers: [
        { provide: DATABASE_CONFIG_TOKEN, useValue: resolved },
        { provide: SQLITE_BUNDLE_TOKEN, useValue: bundle },
        { provide: DRIZZLE_DB_TOKEN, useValue: bundle.db },
        ...modelProviders,
      ],
      exports: [
        DATABASE_CONFIG_TOKEN,
        SQLITE_BUNDLE_TOKEN,
        DRIZZLE_DB_TOKEN,
        ...modelProviders.map((p) => p.provide),
      ],
    };
  }
}
