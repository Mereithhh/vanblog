import * as net from 'node:net';
import * as path from 'node:path';
import { loadConfig } from 'src/utils/loadConfig';

export type DatabaseDriver = 'sqlite' | 'mongodb';

export interface ResolvedDatabaseConfig {
  driver: DatabaseDriver;
  mongoUrl: string;
  sqlitePath: string;
}

export function buildMongoUrlFromParts(): string {
  const db = {
    host: loadConfig('database.host', 'mongo'),
    port: loadConfig('database.port', '27017'),
    user: loadConfig('database.user', ''),
    passwd: loadConfig('database.passwd', ''),
    name: loadConfig('database.name', 'vanBlog'),
  };

  let authInfo = '';
  if (db.user !== '' && db.passwd === '') authInfo = `${db.user}@`;
  if (db.user !== '' && db.passwd !== '') authInfo = `${db.user}:${db.passwd}@`;

  return `mongodb://${authInfo}${db.host}:${db.port}/${db.name}?authSource=admin`;
}

export function parseSqlitePathFromUrl(url: string): string {
  const trimmed = String(url || '').trim();
  if (trimmed.startsWith('sqlite:///')) {
    return trimmed.slice('sqlite://'.length);
  }
  if (trimmed.startsWith('sqlite://')) {
    return trimmed.slice('sqlite://'.length);
  }
  if (trimmed.startsWith('sqlite:')) {
    return trimmed.slice('sqlite:'.length);
  }
  if (trimmed.startsWith('file:')) {
    return trimmed.slice('file:'.length);
  }
  return trimmed;
}

export function defaultSqlitePath(): string {
  const explicit = process.env.VAN_BLOG_SQLITE_PATH || loadConfig('database.sqlitePath', '');
  if (explicit) {
    return path.resolve(explicit);
  }
  if (process.env.NODE_ENV === 'production') {
    return '/app/data/vanblog.db';
  }
  return path.resolve(process.cwd(), 'data/vanblog.db');
}

export function resolveDatabaseConfigSync(): ResolvedDatabaseConfig {
  const rawDriver = String(
    process.env.VAN_BLOG_DATABASE_DRIVER || loadConfig('database.driver', ''),
  )
    .trim()
    .toLowerCase();
  const rawUrl = String(
    process.env.VAN_BLOG_DATABASE_URL || loadConfig('database.url', ''),
  ).trim();

  if (rawDriver === 'sqlite' || rawUrl.startsWith('sqlite:') || rawUrl.startsWith('file:')) {
    const sqlitePath =
      rawUrl.startsWith('sqlite:') || rawUrl.startsWith('file:')
        ? parseSqlitePathFromUrl(rawUrl)
        : defaultSqlitePath();
    return {
      driver: 'sqlite',
      mongoUrl: '',
      sqlitePath,
    };
  }

  if (
    rawDriver === 'mongodb' ||
    rawDriver === 'mongo' ||
    rawUrl.startsWith('mongodb://') ||
    rawUrl.startsWith('mongodb+srv://')
  ) {
    return {
      driver: 'mongodb',
      mongoUrl: rawUrl || buildMongoUrlFromParts(),
      sqlitePath: defaultSqlitePath(),
    };
  }

  // If explicit database host was configured, honor MongoDB for backward compatibility.
  if (process.env.VAN_BLOG_DATABASE_HOST) {
    return {
      driver: 'mongodb',
      mongoUrl: buildMongoUrlFromParts(),
      sqlitePath: defaultSqlitePath(),
    };
  }

  // Default to embedded SQLite for zero-dependency deployments.
  return {
    driver: 'sqlite',
    mongoUrl: buildMongoUrlFromParts(),
    sqlitePath: defaultSqlitePath(),
  };
}

function canReachTcp(host: string, port: number, timeoutMs = 500): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    try {
      socket.connect(port, host);
    } catch {
      finish(false);
    }
  });
}

/**
 * Startup auto-detection:
 * - Explicit VAN_BLOG_DATABASE_DRIVER or VAN_BLOG_DATABASE_URL always wins.
 * - If neither is set (e.g. legacy docker-compose.yml with a sibling `mongo` container),
 *   probe `mongo:27017` briefly: if reachable, keep MongoDB for 100% seamless upgrades;
 *   otherwise boot on embedded SQLite automatically.
 */
export async function detectAndApplyDatabaseDriver(): Promise<ResolvedDatabaseConfig> {
  const hasExplicitDriver = Boolean(
    process.env.VAN_BLOG_DATABASE_DRIVER || loadConfig('database.driver', ''),
  );
  const hasExplicitUrl = Boolean(
    process.env.VAN_BLOG_DATABASE_URL || loadConfig('database.url', ''),
  );
  const hasExplicitHost = Boolean(process.env.VAN_BLOG_DATABASE_HOST);

  if (!hasExplicitDriver && !hasExplicitUrl && !hasExplicitHost) {
    const mongoReachable = await canReachTcp('mongo', 27017, 600);
    if (mongoReachable) {
      process.env.VAN_BLOG_DATABASE_DRIVER = 'mongodb';
    } else {
      process.env.VAN_BLOG_DATABASE_DRIVER = 'sqlite';
    }
  }

  return resolveDatabaseConfigSync();
}
