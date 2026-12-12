import Database from 'better-sqlite3';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { sqliteSchema } from './schema';

export type VanBlogDrizzleDb = BetterSQLite3Database<typeof sqliteSchema>;

export interface SqliteConnectionBundle {
  sqlite: Database.Database;
  db: VanBlogDrizzleDb;
  filePath: string;
}

const MIGRATION_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS articles (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    top INTEGER NOT NULL DEFAULT 0,
    category TEXT NOT NULL DEFAULT '',
    hidden INTEGER NOT NULL DEFAULT 0,
    author TEXT DEFAULT '',
    pathname TEXT NOT NULL DEFAULT '',
    private INTEGER NOT NULL DEFAULT 0,
    password TEXT NOT NULL DEFAULT '',
    deleted INTEGER NOT NULL DEFAULT 0,
    viewer INTEGER NOT NULL DEFAULT 0,
    visited INTEGER NOT NULL DEFAULT 0,
    copyright TEXT,
    cover TEXT DEFAULT '',
    last_visited_time TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category)`,
  `CREATE INDEX IF NOT EXISTS idx_articles_pathname ON articles(pathname)`,
  `CREATE INDEX IF NOT EXISTS idx_articles_deleted ON articles(deleted)`,
  `CREATE INDEX IF NOT EXISTS idx_articles_created_at ON articles(created_at)`,

  `CREATE TABLE IF NOT EXISTS drafts (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    author TEXT DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    deleted INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_drafts_deleted ON drafts(deleted)`,

  `CREATE TABLE IF NOT EXISTS categories (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL DEFAULT 'category',
    private INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,
    password TEXT,
    meta TEXT DEFAULT '{}',
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_categories_order ON categories("order")`,

  `CREATE TABLE IF NOT EXISTS metas (
    _id TEXT PRIMARY KEY,
    links TEXT NOT NULL DEFAULT '[]',
    socials TEXT NOT NULL DEFAULT '[]',
    menus TEXT NOT NULL DEFAULT '[]',
    rewards TEXT NOT NULL DEFAULT '[]',
    about TEXT NOT NULL DEFAULT '{}',
    site_info TEXT NOT NULL DEFAULT '{}',
    categories TEXT NOT NULL DEFAULT '[]',
    tags TEXT NOT NULL DEFAULT '[]',
    total_word_count INTEGER NOT NULL DEFAULT 0,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,

  `CREATE TABLE IF NOT EXISTS users (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password TEXT NOT NULL,
    created_at TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'admin',
    nickname TEXT,
    permissions TEXT DEFAULT '[]',
    salt TEXT NOT NULL DEFAULT '',
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_users_name ON users(name)`,

  `CREATE TABLE IF NOT EXISTS viewers (
    _id TEXT PRIMARY KEY,
    visited INTEGER NOT NULL DEFAULT 0,
    viewer INTEGER NOT NULL DEFAULT 0,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_viewers_date ON viewers(date)`,

  `CREATE TABLE IF NOT EXISTS visits (
    _id TEXT PRIMARY KEY,
    visited INTEGER NOT NULL DEFAULT 0,
    viewer INTEGER NOT NULL DEFAULT 0,
    date TEXT NOT NULL,
    pathname TEXT NOT NULL,
    last_visited_time TEXT,
    created_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_visits_date_path ON visits(date, pathname)`,

  `CREATE TABLE IF NOT EXISTS settings (
    _id TEXT PRIMARY KEY,
    type TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL DEFAULT '{}',
    extra TEXT NOT NULL DEFAULT '{}'
  )`,

  `CREATE TABLE IF NOT EXISTS statics (
    _id TEXT PRIMARY KEY,
    static_type TEXT NOT NULL DEFAULT 'img',
    storage_type TEXT NOT NULL DEFAULT 'local',
    file_type TEXT DEFAULT '',
    real_path TEXT DEFAULT '',
    meta TEXT DEFAULT '{}',
    name TEXT DEFAULT '',
    sign TEXT DEFAULT '',
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_statics_sign ON statics(sign)`,
  `CREATE INDEX IF NOT EXISTS idx_statics_type ON statics(static_type)`,

  `CREATE TABLE IF NOT EXISTS custom_pages (
    _id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    path TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL DEFAULT 'file',
    html TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,

  `CREATE TABLE IF NOT EXISTS tokens (
    _id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    token TEXT NOT NULL,
    name TEXT,
    expires_in INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    disabled INTEGER NOT NULL DEFAULT 0,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_tokens_token ON tokens(token)`,

  `CREATE TABLE IF NOT EXISTS pipelines (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    description TEXT DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 0,
    deps TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    event_name TEXT NOT NULL DEFAULT '',
    script TEXT DEFAULT '',
    deleted INTEGER NOT NULL DEFAULT 0,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_pipelines_event ON pipelines(event_name)`,

  `CREATE TABLE IF NOT EXISTS comments (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    url TEXT NOT NULL,
    nick TEXT NOT NULL DEFAULT '',
    mail TEXT DEFAULT '',
    link TEXT DEFAULT '',
    ip TEXT DEFAULT '',
    ua TEXT DEFAULT '',
    os TEXT DEFAULT '',
    browser TEXT DEFAULT '',
    comment TEXT NOT NULL DEFAULT '',
    raw_comment TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'approved',
    pid INTEGER,
    rid INTEGER,
    sticky INTEGER NOT NULL DEFAULT 0,
    like INTEGER NOT NULL DEFAULT 0,
    liked_by TEXT NOT NULL DEFAULT '[]',
    user_id INTEGER,
    is_admin INTEGER NOT NULL DEFAULT 0,
    avatar TEXT DEFAULT '',
    legacy_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_comments_url ON comments(url)`,
  `CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status)`,
  `CREATE INDEX IF NOT EXISTS idx_comments_rid ON comments(rid)`,

  `CREATE TABLE IF NOT EXISTS comment_users (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    url TEXT DEFAULT '',
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    avatar TEXT DEFAULT '',
    type TEXT NOT NULL DEFAULT 'guest',
    label TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,

  `CREATE TABLE IF NOT EXISTS comment_reactions (
    _id TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    reaction_index INTEGER NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    voters TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_reactions_url_idx ON comment_reactions(url, reaction_index)`,

  `CREATE TABLE IF NOT EXISTS article_revisions (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    target_type TEXT NOT NULL DEFAULT 'article',
    target_id INTEGER NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    category TEXT DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    summary TEXT DEFAULT '',
    author TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_revisions_target ON article_revisions(target_type, target_id)`,

  `CREATE TABLE IF NOT EXISTS plugins (
    _id TEXT PRIMARY KEY,
    plugin_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0.0',
    author TEXT DEFAULT '',
    description TEXT DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 0,
    builtin INTEGER NOT NULL DEFAULT 0,
    manifest TEXT NOT NULL DEFAULT '{}',
    config TEXT NOT NULL DEFAULT '{}',
    script TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,

  `CREATE TABLE IF NOT EXISTS themes (
    _id TEXT PRIMARY KEY,
    theme_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0.0',
    author TEXT DEFAULT '',
    description TEXT DEFAULT '',
    active INTEGER NOT NULL DEFAULT 0,
    builtin INTEGER NOT NULL DEFAULT 0,
    manifest TEXT NOT NULL DEFAULT '{}',
    config TEXT NOT NULL DEFAULT '{}',
    custom_css TEXT DEFAULT '',
    custom_head TEXT DEFAULT '',
    custom_script TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,

  `CREATE TABLE IF NOT EXISTS article_templates (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    title_template TEXT DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    category TEXT DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,

  `CREATE TABLE IF NOT EXISTS moments (
    _id TEXT PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    content TEXT NOT NULL DEFAULT '',
    images TEXT NOT NULL DEFAULT '[]',
    tags TEXT NOT NULL DEFAULT '[]',
    author TEXT DEFAULT '',
    hidden INTEGER NOT NULL DEFAULT 0,
    like INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}'
  )`,
];

export function createSqliteConnection(filePath: string): SqliteConnectionBundle {
  if (filePath !== ':memory:') {
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
  }
  const sqlite = new Database(filePath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('synchronous = NORMAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('busy_timeout = 5000');

  for (const stmt of MIGRATION_STATEMENTS) {
    sqlite.exec(stmt);
  }

  const db = drizzle(sqlite, { schema: sqliteSchema });
  return { sqlite, db, filePath };
}
