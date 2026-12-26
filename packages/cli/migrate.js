#!/usr/bin/env node
/**
 * VanBlog MongoDB -> SQLite Migration CLI
 * Usage:
 *   node migrate.js --from mongodb://... --to /app/data/vanblog.db [--waline-db waline]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { MongoClient } = require('mongodb');
const Database = require('better-sqlite3');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--from') args.from = argv[++i];
    else if (k === '--to') args.to = argv[++i];
    else if (k === '--waline-db') args.walineDb = argv[++i];
  }
  return args;
}

const iso = (val) => {
  if (!val) return new Date().toISOString();
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const mongoUrl = args.from || process.env.VAN_BLOG_DATABASE_URL;
  const sqlitePath = args.to || process.env.VAN_BLOG_SQLITE_PATH || '/app/data/vanblog.db';
  const walineDbName = args.walineDb || process.env.VAN_BLOG_WALINE_DB || 'waline';

  if (!mongoUrl || !mongoUrl.startsWith('mongodb')) {
    console.error('请通过 --from mongodb://... 或 VAN_BLOG_DATABASE_URL 指定源 MongoDB 地址');
    process.exit(1);
  }

  const dbName = new URL(mongoUrl).pathname.slice(1) || 'vanBlog';
  fs.mkdirSync(path.dirname(path.resolve(sqlitePath)), { recursive: true });

  console.log(`[migrate] 连接 MongoDB (${dbName})...`);
  const client = new MongoClient(mongoUrl);
  await client.connect();
  const mdb = client.db(dbName);
  const sqlite = new Database(sqlitePath);
  sqlite.pragma('journal_mode = WAL');

  // Ensure tables exist via server DDL if available, else minimal tables
  const createStatements = [
    `CREATE TABLE IF NOT EXISTS articles (_id TEXT PRIMARY KEY, id INTEGER NOT NULL UNIQUE, title TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '[]', top INTEGER NOT NULL DEFAULT 0, category TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, author TEXT DEFAULT '', pathname TEXT NOT NULL DEFAULT '', private INTEGER NOT NULL DEFAULT 0, password TEXT NOT NULL DEFAULT '', deleted INTEGER NOT NULL DEFAULT 0, viewer INTEGER NOT NULL DEFAULT 0, visited INTEGER NOT NULL DEFAULT 0, copyright TEXT, cover TEXT DEFAULT '', last_visited_time TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS drafts (_id TEXT PRIMARY KEY, id INTEGER NOT NULL UNIQUE, title TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '[]', author TEXT DEFAULT '', category TEXT NOT NULL DEFAULT '', deleted INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS categories (_id TEXT PRIMARY KEY, id INTEGER NOT NULL UNIQUE, name TEXT NOT NULL UNIQUE, type TEXT NOT NULL DEFAULT 'category', private INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, "order" INTEGER NOT NULL DEFAULT 0, password TEXT, meta TEXT DEFAULT '{}', extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS metas (_id TEXT PRIMARY KEY, links TEXT NOT NULL DEFAULT '[]', socials TEXT NOT NULL DEFAULT '[]', menus TEXT NOT NULL DEFAULT '[]', rewards TEXT NOT NULL DEFAULT '[]', about TEXT NOT NULL DEFAULT '{}', site_info TEXT NOT NULL DEFAULT '{}', categories TEXT NOT NULL DEFAULT '[]', tags TEXT NOT NULL DEFAULT '[]', total_word_count INTEGER NOT NULL DEFAULT 0, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS users (_id TEXT PRIMARY KEY, id INTEGER NOT NULL UNIQUE, name TEXT NOT NULL, password TEXT NOT NULL, created_at TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'admin', nickname TEXT, permissions TEXT DEFAULT '[]', salt TEXT NOT NULL DEFAULT '', extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS viewers (_id TEXT PRIMARY KEY, visited INTEGER NOT NULL DEFAULT 0, viewer INTEGER NOT NULL DEFAULT 0, date TEXT NOT NULL, created_at TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS visits (_id TEXT PRIMARY KEY, visited INTEGER NOT NULL DEFAULT 0, viewer INTEGER NOT NULL DEFAULT 0, date TEXT NOT NULL, pathname TEXT NOT NULL, last_visited_time TEXT, created_at TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS settings (_id TEXT PRIMARY KEY, type TEXT NOT NULL UNIQUE, value TEXT NOT NULL DEFAULT '{}', extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS statics (_id TEXT PRIMARY KEY, static_type TEXT NOT NULL DEFAULT 'img', storage_type TEXT NOT NULL DEFAULT 'local', file_type TEXT DEFAULT '', real_path TEXT DEFAULT '', meta TEXT DEFAULT '{}', name TEXT DEFAULT '', sign TEXT DEFAULT '', updated_at TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS custom_pages (_id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, path TEXT NOT NULL UNIQUE, type TEXT NOT NULL DEFAULT 'file', html TEXT DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS tokens (_id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, token TEXT NOT NULL, name TEXT, expires_in INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, disabled INTEGER NOT NULL DEFAULT 0, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS pipelines (_id TEXT PRIMARY KEY, id INTEGER NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', description TEXT DEFAULT '', enabled INTEGER NOT NULL DEFAULT 0, deps TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, event_name TEXT NOT NULL DEFAULT '', script TEXT DEFAULT '', deleted INTEGER NOT NULL DEFAULT 0, extra TEXT NOT NULL DEFAULT '{}')`,
    `CREATE TABLE IF NOT EXISTS comments (_id TEXT PRIMARY KEY, id INTEGER NOT NULL UNIQUE, url TEXT NOT NULL, nick TEXT NOT NULL DEFAULT '', mail TEXT DEFAULT '', link TEXT DEFAULT '', ip TEXT DEFAULT '', ua TEXT DEFAULT '', os TEXT DEFAULT '', browser TEXT DEFAULT '', comment TEXT NOT NULL DEFAULT '', raw_comment TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'approved', pid INTEGER, rid INTEGER, sticky INTEGER NOT NULL DEFAULT 0, like INTEGER NOT NULL DEFAULT 0, liked_by TEXT NOT NULL DEFAULT '[]', user_id INTEGER, is_admin INTEGER NOT NULL DEFAULT 0, avatar TEXT DEFAULT '', legacy_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '{}')`,
  ];
  for (const sql of createStatements) sqlite.exec(sql);

  const tx = sqlite.transaction((rows, stmt) => {
    for (const r of rows) stmt.run(r);
  });

  // Migrate articles
  const articles = await mdb.collection('articles').find({}).toArray();
  tx(
    articles.map((a) => ({
      _id: String(a._id || crypto.randomBytes(12).toString('hex')),
      id: Number(a.id),
      title: a.title || '',
      content: a.content || '',
      tags: JSON.stringify(a.tags || []),
      top: Number(a.top || 0),
      category: a.category || '',
      hidden: a.hidden ? 1 : 0,
      author: a.author || '',
      pathname: a.pathname || '',
      private: a.private ? 1 : 0,
      password: a.password || '',
      deleted: a.deleted ? 1 : 0,
      viewer: Number(a.viewer || 0),
      visited: Number(a.visited || 0),
      copyright: a.copyright ?? null,
      cover: a.cover || '',
      last_visited_time: a.lastVisitedTime ? iso(a.lastVisitedTime) : null,
      created_at: iso(a.createdAt),
      updated_at: iso(a.updatedAt),
      extra: '{}',
    })),
    sqlite.prepare(
      `INSERT OR REPLACE INTO articles (_id,id,title,content,tags,top,category,hidden,author,pathname,private,password,deleted,viewer,visited,copyright,cover,last_visited_time,created_at,updated_at,extra)
       VALUES (@_id,@id,@title,@content,@tags,@top,@category,@hidden,@author,@pathname,@private,@password,@deleted,@viewer,@visited,@copyright,@cover,@last_visited_time,@created_at,@updated_at,@extra)`,
    ),
  );
  console.log(`[migrate] articles: ${articles.length}`);

  // Migrate drafts
  const drafts = await mdb.collection('drafts').find({}).toArray();
  tx(
    drafts.map((d) => ({
      _id: String(d._id || crypto.randomBytes(12).toString('hex')),
      id: Number(d.id),
      title: d.title || '',
      content: d.content || '',
      tags: JSON.stringify(d.tags || []),
      author: d.author || '',
      category: d.category || '',
      deleted: d.deleted ? 1 : 0,
      created_at: iso(d.createdAt),
      updated_at: iso(d.updatedAt),
      extra: '{}',
    })),
    sqlite.prepare(
      `INSERT OR REPLACE INTO drafts (_id,id,title,content,tags,author,category,deleted,created_at,updated_at,extra)
       VALUES (@_id,@id,@title,@content,@tags,@author,@category,@deleted,@created_at,@updated_at,@extra)`,
    ),
  );
  console.log(`[migrate] drafts: ${drafts.length}`);

  // Migrate categories
  const categories = await mdb.collection('categories').find({}).toArray();
  tx(
    categories.map((c, idx) => ({
      _id: String(c._id || crypto.randomBytes(12).toString('hex')),
      id: Number(c.id ?? idx + 1),
      name: c.name || `cat-${idx}`,
      type: c.type || 'category',
      private: c.private ? 1 : 0,
      hidden: c.hidden ? 1 : 0,
      order: Number(c.order || 0),
      password: c.password ?? null,
      meta: JSON.stringify(c.meta || {}),
      extra: '{}',
    })),
    sqlite.prepare(
      `INSERT OR REPLACE INTO categories (_id,id,name,type,private,hidden,"order",password,meta,extra)
       VALUES (@_id,@id,@name,@type,@private,@hidden,@order,@password,@meta,@extra)`,
    ),
  );
  console.log(`[migrate] categories: ${categories.length}`);

  // Migrate metas
  const metas = await mdb.collection('metas').find({}).toArray();
  tx(
    metas.map((m) => ({
      _id: String(m._id || crypto.randomBytes(12).toString('hex')),
      links: JSON.stringify(m.links || []),
      socials: JSON.stringify(m.socials || []),
      menus: JSON.stringify(m.menus || []),
      rewards: JSON.stringify(m.rewards || []),
      about: JSON.stringify(m.about || { updatedAt: new Date(), content: '' }),
      site_info: JSON.stringify(m.siteInfo || {}),
      categories: JSON.stringify(m.categories || []),
      tags: JSON.stringify(m.tags || []),
      total_word_count: Number(m.totalWordCount || 0),
      extra: '{}',
    })),
    sqlite.prepare(
      `INSERT OR REPLACE INTO metas (_id,links,socials,menus,rewards,about,site_info,categories,tags,total_word_count,extra)
       VALUES (@_id,@links,@socials,@menus,@rewards,@about,@site_info,@categories,@tags,@total_word_count,@extra)`,
    ),
  );
  console.log(`[migrate] metas: ${metas.length}`);

  // Migrate users
  const users = await mdb.collection('users').find({}).toArray();
  tx(
    users.map((u, idx) => ({
      _id: String(u._id || crypto.randomBytes(12).toString('hex')),
      id: Number(u.id ?? idx),
      name: u.name || '',
      password: u.password || '',
      created_at: iso(u.createdAt),
      type: u.type || 'admin',
      nickname: u.nickname ?? null,
      permissions: JSON.stringify(u.permissions || []),
      salt: u.salt || '',
      extra: JSON.stringify({
        ...(u.twoFactorEnabled !== undefined ? { twoFactorEnabled: Boolean(u.twoFactorEnabled) } : {}),
        ...(u.twoFactorSecret ? { twoFactorSecret: u.twoFactorSecret } : {}),
        ...(Array.isArray(u.twoFactorRecoveryCodes)
          ? { twoFactorRecoveryCodes: u.twoFactorRecoveryCodes }
          : {}),
        ...(typeof u.twoFactorLastStep === 'number' ? { twoFactorLastStep: u.twoFactorLastStep } : {}),
        ...(Array.isArray(u.passkeys) ? { passkeys: u.passkeys } : {}),
      }),
    })),
    sqlite.prepare(
      `INSERT OR REPLACE INTO users (_id,id,name,password,created_at,type,nickname,permissions,salt,extra)
       VALUES (@_id,@id,@name,@password,@created_at,@type,@nickname,@permissions,@salt,@extra)`,
    ),
  );
  console.log(`[migrate] users: ${users.length}`);

  // Migrate settings
  const settings = await mdb.collection('settings').find({}).toArray();
  tx(
    settings.map((s) => ({
      _id: String(s._id || crypto.randomBytes(12).toString('hex')),
      type: s.type,
      value: JSON.stringify(s.value || {}),
      extra: '{}',
    })),
    sqlite.prepare(`INSERT OR REPLACE INTO settings (_id,type,value,extra) VALUES (@_id,@type,@value,@extra)`),
  );
  console.log(`[migrate] settings: ${settings.length}`);

  // Migrate statics
  const statics = await mdb.collection('statics').find({}).toArray();
  tx(
    statics.map((s) => ({
      _id: String(s._id || crypto.randomBytes(12).toString('hex')),
      static_type: s.staticType || 'img',
      storage_type: s.storageType || 'local',
      file_type: s.fileType || '',
      real_path: s.realPath || '',
      meta: JSON.stringify(s.meta || {}),
      name: s.name || '',
      sign: s.sign || '',
      updated_at: iso(s.updatedAt),
      extra: '{}',
    })),
    sqlite.prepare(
      `INSERT OR REPLACE INTO statics (_id,static_type,storage_type,file_type,real_path,meta,name,sign,updated_at,extra)
       VALUES (@_id,@static_type,@storage_type,@file_type,@real_path,@meta,@name,@sign,@updated_at,@extra)`,
    ),
  );
  console.log(`[migrate] statics: ${statics.length}`);

  // Migrate viewers & visits
  const viewers = await mdb.collection('viewers').find({}).toArray();
  tx(
    viewers.map((v) => ({
      _id: String(v._id || crypto.randomBytes(12).toString('hex')),
      visited: Number(v.visited || 0),
      viewer: Number(v.viewer || 0),
      date: v.date || '',
      created_at: iso(v.createdAt),
      extra: '{}',
    })),
    sqlite.prepare(`INSERT OR REPLACE INTO viewers (_id,visited,viewer,date,created_at,extra) VALUES (@_id,@visited,@viewer,@date,@created_at,@extra)`),
  );

  const visits = await mdb.collection('visits').find({}).toArray();
  tx(
    visits.map((v) => ({
      _id: String(v._id || crypto.randomBytes(12).toString('hex')),
      visited: Number(v.visited || 0),
      viewer: Number(v.viewer || 0),
      date: v.date || '',
      pathname: v.pathname || '',
      last_visited_time: v.lastVisitedTime ? iso(v.lastVisitedTime) : null,
      created_at: iso(v.createdAt),
      extra: '{}',
    })),
    sqlite.prepare(
      `INSERT OR REPLACE INTO visits (_id,visited,viewer,date,pathname,last_visited_time,created_at,extra)
       VALUES (@_id,@visited,@viewer,@date,@pathname,@last_visited_time,@created_at,@extra)`,
    ),
  );
  console.log(`[migrate] viewers: ${viewers.length}, visits: ${visits.length}`);

  // Migrate custompages, tokens, pipelines
  const customPages = await mdb.collection('custompages').find({}).toArray();
  tx(
    customPages.map((p) => ({
      _id: String(p._id || crypto.randomBytes(12).toString('hex')),
      name: p.name,
      path: p.path,
      type: p.type || 'file',
      html: p.html || '',
      created_at: iso(p.createdAt),
      updated_at: iso(p.updatedAt),
      extra: '{}',
    })),
    sqlite.prepare(`INSERT OR REPLACE INTO custom_pages (_id,name,path,type,html,created_at,updated_at,extra) VALUES (@_id,@name,@path,@type,@html,@created_at,@updated_at,@extra)`),
  );

  const tokens = await mdb.collection('tokens').find({}).toArray();
  tx(
    tokens.map((t) => ({
      _id: String(t._id || crypto.randomBytes(12).toString('hex')),
      user_id: Number(t.userId || 0),
      token: t.token || '',
      name: t.name ?? null,
      expires_in: Number(t.expiresIn || 0),
      created_at: iso(t.createdAt),
      disabled: t.disabled ? 1 : 0,
      extra: '{}',
    })),
    sqlite.prepare(`INSERT OR REPLACE INTO tokens (_id,user_id,token,name,expires_in,created_at,disabled,extra) VALUES (@_id,@user_id,@token,@name,@expires_in,@created_at,@disabled,@extra)`),
  );

  const pipelines = await mdb.collection('pipelines').find({}).toArray();
  tx(
    pipelines.map((p, idx) => ({
      _id: String(p._id || crypto.randomBytes(12).toString('hex')),
      id: Number(p.id ?? idx + 1),
      name: p.name || '',
      description: p.description || '',
      enabled: p.enabled ? 1 : 0,
      deps: JSON.stringify(p.deps || []),
      created_at: iso(p.createdAt),
      updated_at: iso(p.updatedAt),
      event_name: p.eventName || '',
      script: p.script || '',
      deleted: p.deleted ? 1 : 0,
      extra: '{}',
    })),
    sqlite.prepare(`INSERT OR REPLACE INTO pipelines (_id,id,name,description,enabled,deps,created_at,updated_at,event_name,script,deleted,extra) VALUES (@_id,@id,@name,@description,@enabled,@deps,@created_at,@updated_at,@event_name,@script,@deleted,@extra)`),
  );
  console.log(`[migrate] customPages: ${customPages.length}, tokens: ${tokens.length}, pipelines: ${pipelines.length}`);

  // Migrate legacy Waline comments if present
  try {
    const walineDb = client.db(walineDbName);
    const walineComments = await walineDb.collection('Comment').find({}).sort({ insertedAt: 1 }).toArray();
    if (walineComments.length > 0) {
      const idMap = new Map();
      let seq = 1;
      for (const wc of walineComments) {
        idMap.set(String(wc._id), seq++);
      }
      const rows = walineComments.map((wc) => ({
        _id: String(wc._id),
        id: idMap.get(String(wc._id)),
        url: wc.url || '/',
        nick: wc.nick || '匿名',
        mail: wc.mail || '',
        link: wc.link || '',
        ip: wc.ip || '',
        ua: wc.ua || '',
        os: '',
        browser: '',
        comment: wc.comment || '',
        raw_comment: wc.comment || '',
        status: wc.status === 'waiting' || wc.status === 'spam' ? wc.status : 'approved',
        pid: wc.pid ? idMap.get(String(wc.pid)) ?? null : null,
        rid: wc.rid ? idMap.get(String(wc.rid)) ?? null : null,
        sticky: wc.sticky ? 1 : 0,
        like: Number(wc.like || 0),
        liked_by: '[]',
        user_id: null,
        is_admin: wc.type === 'administrator' ? 1 : 0,
        avatar: '',
        legacy_id: String(wc._id),
        created_at: iso(wc.insertedAt || wc.createdAt),
        updated_at: iso(wc.updatedAt || wc.insertedAt),
        extra: '{}',
      }));
      tx(
        rows,
        sqlite.prepare(
          `INSERT OR REPLACE INTO comments (_id,id,url,nick,mail,link,ip,ua,os,browser,comment,raw_comment,status,pid,rid,sticky,like,liked_by,user_id,is_admin,avatar,legacy_id,created_at,updated_at,extra)
           VALUES (@_id,@id,@url,@nick,@mail,@link,@ip,@ua,@os,@browser,@comment,@raw_comment,@status,@pid,@rid,@sticky,@like,@liked_by,@user_id,@is_admin,@avatar,@legacy_id,@created_at,@updated_at,@extra)`,
        ),
      );
      console.log(`[migrate] legacy Waline comments (${walineDbName}.Comment): ${rows.length}`);
    }
  } catch (err) {
    console.log(`[migrate] 未发现或跳过 Waline 评论迁移: ${err.message}`);
  }

  sqlite.close();
  await client.close();
  console.log(`[migrate] 迁移完成 -> ${sqlitePath}`);
}

main().catch((err) => {
  console.error('[migrate] 迁移失败:', err);
  process.exit(1);
});
