#!/usr/bin/env node

const http = require('http');
const fs = require('fs');
const { MongoClient } = require('mongodb');

const defaultMongoUri =
  process.env.VAN_BLOG_DATABASE_URL || 'mongodb://mongo:27017/vanBlog?authSource=admin';
const defaultSqlitePath = process.env.VAN_BLOG_SQLITE_PATH || '/app/data/vanblog.db';

const readString = (prompt) => {
  if (!process.stdin.isTTY) {
    return Promise.resolve('');
  }
  process.stdout.write(prompt);
  return new Promise((resolve) => {
    const onData = (data) => {
      cleanup();
      resolve(data.toString().trim());
    };
    const onEnd = () => {
      cleanup();
      resolve('');
    };
    const cleanup = () => {
      process.stdin.off('data', onData);
      process.stdin.off('end', onEnd);
    };
    process.stdin.once('data', onData);
    process.stdin.once('end', onEnd);
  });
};

const parseDBfromURI = (uriToParse) => {
  const obj = new URL(uriToParse);
  return obj.pathname.slice(1);
};

const disableCaddyRedirect = () => {
  return new Promise((resolve) => {
    const req = http.request(
      {
        method: 'DELETE',
        host: '127.0.0.1',
        port: 2019,
        path: '/config/apps/http/servers/srv1/listener_wrappers',
      },
      (res) => {
        res.resume();
        resolve(res.statusCode < 400 || res.statusCode === 404);
      },
    );
    req.on('error', () => resolve(false));
    req.end();
  });
};

const tryConnectDB = (client) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('连接数据库超时'));
    }, 5000);
    client
      .connect()
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
};

const resetSqliteHttps = async (sqlitePath) => {
  const Database = require('better-sqlite3');
  const db = new Database(sqlitePath);
  try {
    const info = db.prepare(`DELETE FROM settings WHERE type = 'https'`).run();
    console.log('SQLite 删除 HTTPS 设置成功，删除的条目数：', info.changes);
  } finally {
    db.close();
  }
  const caddyOk = await disableCaddyRedirect();
  if (caddyOk) {
    console.log('已关闭 Caddy https 自动重定向，HTTP / IP 访问应已恢复');
  } else {
    console.log('未能通过 Caddy API 关闭重定向，请重启 vanblog 后生效');
  }
};

const resetMongoHttps = async (client, dbName) => {
  const db = client.db(dbName);
  const col = db.collection('settings');
  const result = await col.deleteMany({ type: 'https' });
  console.log('删除 HTTPS 设置成功，删除的条目数：', result.deletedCount);
  const caddyOk = await disableCaddyRedirect();
  if (caddyOk) {
    console.log('已关闭 Caddy https 自动重定向，HTTP / IP 访问应已恢复');
  } else {
    console.log('未能通过 Caddy API 关闭重定向，请重启 vanblog 后生效');
  }
};

const main = async () => {
  const uriFromUser = await readString(
    '输入数据库连接 URL（MongoDB 或 sqlite:///app/data/vanblog.db，留空自动检测）:    \n  ',
  );
  const target = uriFromUser || defaultMongoUri;
  const driver = String(process.env.VAN_BLOG_DATABASE_DRIVER || '').toLowerCase();

  if (
    driver === 'sqlite' ||
    target.startsWith('sqlite:') ||
    target.startsWith('file:') ||
    (!uriFromUser && !process.env.VAN_BLOG_DATABASE_URL && fs.existsSync(defaultSqlitePath))
  ) {
    const sqlitePath = target.startsWith('sqlite:')
      ? target.replace(/^sqlite:\/?\/?/, '/')
      : target.startsWith('file:')
      ? target.replace(/^file:/, '')
      : defaultSqlitePath;
    console.log('使用 SQLite 数据库：', sqlitePath);
    await resetSqliteHttps(sqlitePath);
    process.exit(0);
  }

  const db = parseDBfromURI(target);
  console.log('使用的 MongoDB 连接 URL: ', target, '数据库：', db);
  const client = new MongoClient(target);
  console.log('尝试连接数据库...');
  try {
    await tryConnectDB(client);
    console.log('连接数据库成功');
  } catch (err) {
    console.log('连接数据库失败：', err);
    process.exit(1);
  }
  try {
    await resetMongoHttps(client, db);
  } catch (err) {
    console.log('重置 HTTPS 出错：', err);
    await client.close().catch(() => {});
    process.exit(1);
  }
  await client.close();
  process.exit(0);
};

main();
