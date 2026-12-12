import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { createSqliteConnection } from './client';
import { SQLITE_TABLE_MAPPINGS } from './mappings';
import { createSqliteModel } from './model-adapter';
import { parseSqlitePathFromUrl, resolveDatabaseConfigSync } from '../config';

describe('Drizzle SQLite ORM & ModelAdapter', () => {
  let tmpDir: string;
  let dbFile: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-sqlite-test-'));
    dbFile = path.join(tmpDir, 'vanblog.db');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('persists articles across reconnects with full query/sort/projection/update support', async () => {
    const conn1 = createSqliteConnection(dbFile);
    const articleMapping = SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Article')!;
    const ArticleModel = createSqliteModel(conn1.db, articleMapping);

    const a1 = new ArticleModel({
      id: 1,
      title: 'Hello SQLite',
      content: 'Drizzle ORM rocks',
      tags: ['sqlite', 'drizzle'],
      category: 'Tech',
      top: 1,
      hidden: false,
      private: false,
      deleted: false,
    });
    await a1.save();

    await ArticleModel.create({
      id: 2,
      title: 'Hidden Secret',
      content: 'Secret body',
      tags: ['private'],
      category: 'Diary',
      hidden: true,
      private: true,
      password: '123',
      deleted: false,
    });

    // Tag array containment + regex + $or + projection + countDocuments
    const byTag = await ArticleModel.find({ tags: 'drizzle', deleted: false }).exec();
    expect(byTag).toHaveLength(1);
    expect(byTag[0].title).toBe('Hello SQLite');
    expect(byTag[0].createdAt).toBeInstanceOf(Date);

    const count = await ArticleModel.countDocuments({ deleted: false }).exec();
    expect(count).toBe(2);

    const projected = await ArticleModel.findOne({ id: 2 }, { password: 0, _id: 0 }).exec();
    expect(projected.password).toBeUndefined();
    expect(projected._id).toBeUndefined();
    expect(projected.title).toBe('Hidden Secret');

    await ArticleModel.updateOne({ id: 1 }, { $inc: { viewer: 5 }, $set: { title: 'Updated SQLite' } });
    conn1.sqlite.close();

    // Reopen from disk to prove true SQLite persistence
    const conn2 = createSqliteConnection(dbFile);
    const ArticleModel2 = createSqliteModel(conn2.db, articleMapping);
    const reloaded = await ArticleModel2.findOne({ id: 1 }).exec();
    expect(reloaded.title).toBe('Updated SQLite');
    expect(reloaded.viewer).toBe(5);
    expect(reloaded.tags).toEqual(['sqlite', 'drizzle']);

    const regexMatch = await ArticleModel2.find({ title: { $regex: 'sqlite', $options: 'i' } }).exec();
    expect(regexMatch).toHaveLength(1);
    conn2.sqlite.close();
  });

  it('supports dot-path updates on Meta JSON fields and virtual id on non-numeric-id tables', async () => {
    const conn = createSqliteConnection(':memory:');
    const metaMapping = SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Meta')!;
    const visitMapping = SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Visit')!;
    const MetaModel = createSqliteModel(conn.db, metaMapping);
    const VisitModel = createSqliteModel(conn.db, visitMapping);

    await MetaModel.create({ siteInfo: { siteName: 'Old', baseUrl: 'http://a.test' } });
    await MetaModel.updateOne({}, { 'siteInfo.siteName': 'New' });
    const meta = await MetaModel.findOne({}).exec();
    expect(meta.siteInfo.siteName).toBe('New');
    expect(meta.siteInfo.baseUrl).toBe('http://a.test');

    const v = await VisitModel.create({ date: '2026-12-13', pathname: '/post/1', viewer: 1, visited: 1 });
    expect(v.id).toBe(v._id);
    await VisitModel.updateOne({ _id: v.id }, { viewer: 2, visited: 3 });
    const v2 = await VisitModel.findOne({ date: '2026-12-13', pathname: '/post/1' }).exec();
    expect(v2.viewer).toBe(2);
    expect(v2.visited).toBe(3);
    conn.sqlite.close();
  });

  it('parses sqlite and mongodb database config properly', () => {
    expect(parseSqlitePathFromUrl('sqlite:///app/data/vanblog.db')).toBe('/app/data/vanblog.db');
    expect(parseSqlitePathFromUrl('file:./local.db')).toBe('./local.db');

    const prevDriver = process.env.VAN_BLOG_DATABASE_DRIVER;
    const prevUrl = process.env.VAN_BLOG_DATABASE_URL;
    try {
      process.env.VAN_BLOG_DATABASE_DRIVER = '';
      process.env.VAN_BLOG_DATABASE_URL = 'sqlite:///tmp/test.db';
      expect(resolveDatabaseConfigSync().driver).toBe('sqlite');
      expect(resolveDatabaseConfigSync().sqlitePath).toBe('/tmp/test.db');

      process.env.VAN_BLOG_DATABASE_URL = 'mongodb://localhost:27017/vanBlog';
      expect(resolveDatabaseConfigSync().driver).toBe('mongodb');
    } finally {
      process.env.VAN_BLOG_DATABASE_DRIVER = prevDriver;
      process.env.VAN_BLOG_DATABASE_URL = prevUrl;
    }
  });
});
