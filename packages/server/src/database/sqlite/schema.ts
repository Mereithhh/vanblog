import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const articlesTable = sqliteTable(
  'articles',
  {
    _id: text('_id').primaryKey(),
    id: integer('id').notNull().unique(),
    title: text('title').notNull().default(''),
    content: text('content').notNull().default(''),
    tags: text('tags').notNull().default('[]'),
    top: integer('top').notNull().default(0),
    category: text('category').notNull().default(''),
    hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
    author: text('author').default(''),
    pathname: text('pathname').notNull().default(''),
    private: integer('private', { mode: 'boolean' }).notNull().default(false),
    password: text('password').notNull().default(''),
    deleted: integer('deleted', { mode: 'boolean' }).notNull().default(false),
    viewer: integer('viewer').notNull().default(0),
    visited: integer('visited').notNull().default(0),
    copyright: text('copyright'),
    cover: text('cover').default(''),
    lastVisitedTime: text('last_visited_time'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    categoryIdx: index('idx_articles_category').on(t.category),
    pathnameIdx: index('idx_articles_pathname').on(t.pathname),
    deletedIdx: index('idx_articles_deleted').on(t.deleted),
    createdAtIdx: index('idx_articles_created_at').on(t.createdAt),
  }),
);

export const draftsTable = sqliteTable(
  'drafts',
  {
    _id: text('_id').primaryKey(),
    id: integer('id').notNull().unique(),
    title: text('title').notNull().default(''),
    content: text('content').notNull().default(''),
    tags: text('tags').notNull().default('[]'),
    author: text('author').default(''),
    category: text('category').notNull().default(''),
    deleted: integer('deleted', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    deletedIdx: index('idx_drafts_deleted').on(t.deleted),
  }),
);

export const categoriesTable = sqliteTable(
  'categories',
  {
    _id: text('_id').primaryKey(),
    id: integer('id').notNull().unique(),
    name: text('name').notNull().unique(),
    type: text('type').notNull().default('category'),
    private: integer('private', { mode: 'boolean' }).notNull().default(false),
    hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
    order: integer('order').notNull().default(0),
    password: text('password'),
    meta: text('meta').default('{}'),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    orderIdx: index('idx_categories_order').on(t.order),
  }),
);

export const metasTable = sqliteTable('metas', {
  _id: text('_id').primaryKey(),
  links: text('links').notNull().default('[]'),
  socials: text('socials').notNull().default('[]'),
  menus: text('menus').notNull().default('[]'),
  rewards: text('rewards').notNull().default('[]'),
  about: text('about').notNull().default('{}'),
  siteInfo: text('site_info').notNull().default('{}'),
  categories: text('categories').notNull().default('[]'),
  tags: text('tags').notNull().default('[]'),
  totalWordCount: integer('total_word_count').notNull().default(0),
  extra: text('extra').notNull().default('{}'),
});

export const usersTable = sqliteTable(
  'users',
  {
    _id: text('_id').primaryKey(),
    id: integer('id').notNull().unique(),
    name: text('name').notNull(),
    password: text('password').notNull(),
    createdAt: text('created_at').notNull(),
    type: text('type').notNull().default('admin'),
    nickname: text('nickname'),
    permissions: text('permissions').default('[]'),
    salt: text('salt').notNull().default(''),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    nameIdx: index('idx_users_name').on(t.name),
  }),
);

export const viewersTable = sqliteTable(
  'viewers',
  {
    _id: text('_id').primaryKey(),
    visited: integer('visited').notNull().default(0),
    viewer: integer('viewer').notNull().default(0),
    date: text('date').notNull(),
    createdAt: text('created_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    dateIdx: index('idx_viewers_date').on(t.date),
  }),
);

export const visitsTable = sqliteTable(
  'visits',
  {
    _id: text('_id').primaryKey(),
    visited: integer('visited').notNull().default(0),
    viewer: integer('viewer').notNull().default(0),
    date: text('date').notNull(),
    pathname: text('pathname').notNull(),
    lastVisitedTime: text('last_visited_time'),
    createdAt: text('created_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    datePathnameIdx: index('idx_visits_date_path').on(t.date, t.pathname),
  }),
);

export const settingsTable = sqliteTable('settings', {
  _id: text('_id').primaryKey(),
  type: text('type').notNull().unique(),
  value: text('value').notNull().default('{}'),
  extra: text('extra').notNull().default('{}'),
});

export const staticsTable = sqliteTable(
  'statics',
  {
    _id: text('_id').primaryKey(),
    staticType: text('static_type').notNull().default('img'),
    storageType: text('storage_type').notNull().default('local'),
    fileType: text('file_type').default(''),
    realPath: text('real_path').default(''),
    meta: text('meta').default('{}'),
    name: text('name').default(''),
    sign: text('sign').default(''),
    updatedAt: text('updated_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    signIdx: index('idx_statics_sign').on(t.sign),
    typeIdx: index('idx_statics_type').on(t.staticType),
  }),
);

export const customPagesTable = sqliteTable('custom_pages', {
  _id: text('_id').primaryKey(),
  name: text('name').notNull().unique(),
  path: text('path').notNull().unique(),
  type: text('type').notNull().default('file'),
  html: text('html').default(''),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  extra: text('extra').notNull().default('{}'),
});

export const tokensTable = sqliteTable(
  'tokens',
  {
    _id: text('_id').primaryKey(),
    userId: integer('user_id').notNull(),
    token: text('token').notNull(),
    name: text('name'),
    expiresIn: integer('expires_in').notNull().default(0),
    createdAt: text('created_at').notNull(),
    disabled: integer('disabled', { mode: 'boolean' }).notNull().default(false),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    tokenIdx: index('idx_tokens_token').on(t.token),
  }),
);

export const pipelinesTable = sqliteTable(
  'pipelines',
  {
    _id: text('_id').primaryKey(),
    id: integer('id').notNull().unique(),
    name: text('name').notNull().default(''),
    description: text('description').default(''),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
    deps: text('deps').notNull().default('[]'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    eventName: text('event_name').notNull().default(''),
    script: text('script').default(''),
    deleted: integer('deleted', { mode: 'boolean' }).notNull().default(false),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    eventIdx: index('idx_pipelines_event').on(t.eventName),
  }),
);

export const commentsTable = sqliteTable(
  'comments',
  {
    _id: text('_id').primaryKey(),
    id: integer('id').notNull().unique(),
    url: text('url').notNull(),
    nick: text('nick').notNull().default(''),
    mail: text('mail').default(''),
    link: text('link').default(''),
    ip: text('ip').default(''),
    ua: text('ua').default(''),
    os: text('os').default(''),
    browser: text('browser').default(''),
    comment: text('comment').notNull().default(''),
    rawComment: text('raw_comment').default(''),
    status: text('status').notNull().default('approved'),
    pid: integer('pid'),
    rid: integer('rid'),
    sticky: integer('sticky', { mode: 'boolean' }).notNull().default(false),
    like: integer('like').notNull().default(0),
    likedBy: text('liked_by').notNull().default('[]'),
    userId: integer('user_id'),
    isAdmin: integer('is_admin', { mode: 'boolean' }).notNull().default(false),
    avatar: text('avatar').default(''),
    legacyId: text('legacy_id'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    urlIdx: index('idx_comments_url').on(t.url),
    statusIdx: index('idx_comments_status').on(t.status),
    ridIdx: index('idx_comments_rid').on(t.rid),
  }),
);

export const commentUsersTable = sqliteTable('comment_users', {
  _id: text('_id').primaryKey(),
  id: integer('id').notNull().unique(),
  displayName: text('display_name').notNull(),
  email: text('email').notNull().unique(),
  url: text('url').default(''),
  passwordHash: text('password_hash').notNull(),
  salt: text('salt').notNull(),
  avatar: text('avatar').default(''),
  type: text('type').notNull().default('guest'),
  label: text('label').default(''),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  extra: text('extra').notNull().default('{}'),
});

export const commentReactionsTable = sqliteTable(
  'comment_reactions',
  {
    _id: text('_id').primaryKey(),
    url: text('url').notNull(),
    reactionIndex: integer('reaction_index').notNull(),
    count: integer('count').notNull().default(0),
    voters: text('voters').notNull().default('[]'),
    updatedAt: text('updated_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    urlReactionIdx: uniqueIndex('idx_reactions_url_idx').on(t.url, t.reactionIndex),
  }),
);

export const articleRevisionsTable = sqliteTable(
  'article_revisions',
  {
    _id: text('_id').primaryKey(),
    id: integer('id').notNull().unique(),
    targetType: text('target_type').notNull().default('article'),
    targetId: integer('target_id').notNull(),
    title: text('title').notNull().default(''),
    content: text('content').notNull().default(''),
    category: text('category').default(''),
    tags: text('tags').notNull().default('[]'),
    summary: text('summary').default(''),
    author: text('author').default(''),
    createdAt: text('created_at').notNull(),
    extra: text('extra').notNull().default('{}'),
  },
  (t) => ({
    targetIdx: index('idx_revisions_target').on(t.targetType, t.targetId),
  }),
);

export const pluginsTable = sqliteTable('plugins', {
  _id: text('_id').primaryKey(),
  pluginId: text('plugin_id').notNull().unique(),
  name: text('name').notNull(),
  version: text('version').notNull().default('1.0.0'),
  author: text('author').default(''),
  description: text('description').default(''),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
  builtin: integer('builtin', { mode: 'boolean' }).notNull().default(false),
  manifest: text('manifest').notNull().default('{}'),
  config: text('config').notNull().default('{}'),
  script: text('script').default(''),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  extra: text('extra').notNull().default('{}'),
});

export const themesTable = sqliteTable('themes', {
  _id: text('_id').primaryKey(),
  themeId: text('theme_id').notNull().unique(),
  name: text('name').notNull(),
  version: text('version').notNull().default('1.0.0'),
  author: text('author').default(''),
  description: text('description').default(''),
  active: integer('active', { mode: 'boolean' }).notNull().default(false),
  builtin: integer('builtin', { mode: 'boolean' }).notNull().default(false),
  manifest: text('manifest').notNull().default('{}'),
  config: text('config').notNull().default('{}'),
  customCss: text('custom_css').default(''),
  customHead: text('custom_head').default(''),
  customScript: text('custom_script').default(''),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  extra: text('extra').notNull().default('{}'),
});

export const articleTemplatesTable = sqliteTable('article_templates', {
  _id: text('_id').primaryKey(),
  id: integer('id').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').default(''),
  titleTemplate: text('title_template').default(''),
  content: text('content').notNull().default(''),
  category: text('category').default(''),
  tags: text('tags').notNull().default('[]'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  extra: text('extra').notNull().default('{}'),
});

export const momentsTable = sqliteTable('moments', {
  _id: text('_id').primaryKey(),
  id: integer('id').notNull().unique(),
  content: text('content').notNull().default(''),
  images: text('images').notNull().default('[]'),
  tags: text('tags').notNull().default('[]'),
  author: text('author').default(''),
  hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
  like: integer('like').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  extra: text('extra').notNull().default('{}'),
});

export const sqliteSchema = {
  articlesTable,
  draftsTable,
  categoriesTable,
  metasTable,
  usersTable,
  viewersTable,
  visitsTable,
  settingsTable,
  staticsTable,
  customPagesTable,
  tokensTable,
  pipelinesTable,
  commentsTable,
  commentUsersTable,
  commentReactionsTable,
  articleRevisionsTable,
  pluginsTable,
  themesTable,
  articleTemplatesTable,
  momentsTable,
};
