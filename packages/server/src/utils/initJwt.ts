import * as crypto from 'node:crypto';
import { MongoClient } from 'mongodb';
import { eq } from 'drizzle-orm';
import { resolveDatabaseConfigSync } from 'src/database/config';
import { createSqliteConnection } from 'src/database/sqlite/client';
import { settingsTable } from 'src/database/sqlite/schema';
import { makeSalt } from './crypto';

let cachedSecret: string | null = null;

export const initJwt = async (): Promise<string> => {
  if (cachedSecret) {
    return cachedSecret;
  }

  const dbCfg = resolveDatabaseConfigSync();
  if (dbCfg.driver === 'sqlite') {
    const conn = createSqliteConnection(dbCfg.sqlitePath);
    try {
      const rows = conn.db
        .select()
        .from(settingsTable)
        .where(eq(settingsTable.type, 'jwt'))
        .all();
      if (rows.length > 0) {
        try {
          const parsed = JSON.parse(rows[0].value || '{}');
          if (parsed?.secret) {
            cachedSecret = String(parsed.secret);
            return cachedSecret;
          }
        } catch {
          // fall through to regenerate
        }
      }
      const secret = makeSalt();
      conn.db
        .insert(settingsTable)
        .values({
          _id: crypto.randomBytes(12).toString('hex'),
          type: 'jwt',
          value: JSON.stringify({ secret }),
          extra: '{}',
        })
        .onConflictDoNothing()
        .run();
      cachedSecret = secret;
      return secret;
    } finally {
      conn.sqlite.close();
    }
  }

  const client = new MongoClient(dbCfg.mongoUrl);
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('settings');
    const jwtSetting = await collection.findOne({ type: 'jwt' });
    if (jwtSetting?.value?.secret) {
      cachedSecret = String(jwtSetting.value.secret);
      return cachedSecret;
    }
    const secret = makeSalt();
    await collection.insertOne({ type: 'jwt', value: { secret } });
    cachedSecret = secret;
    return secret;
  } finally {
    await client.close().catch(() => {});
  }
};
