// AX-PM 데이터베이스 클라이언트 — DATABASE_URL이 PostgreSQL이면 axedp.pm, 아니면 로컬 SQLite/libsql로 연결한다.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { drizzle as drizzleLibsql, type LibSQLDatabase } from 'drizzle-orm/libsql';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { pgSchema } from './pg-schema';
import { schema, schemaDdl } from './schema';

export interface DatabaseConfig {
  url?: string;
  authToken?: string;
}

export interface AppDatabase {
  dialect: 'sqlite' | 'postgres';
  client: Client;
  pgPool?: Pool;
  db: LibSQLDatabase<typeof schema>;
  pgDb?: NodePgDatabase<typeof pgSchema>;
  initialize(): Promise<void>;
  close(): Promise<void>;
}

export function isPostgresUrl(url: string | undefined): boolean {
  return Boolean(url && /^postgres(ql)?:\/\//i.test(url.trim()));
}

export function createDatabase(config: DatabaseConfig = {}): AppDatabase {
  const configuredUrl = config.url ?? process.env.TURSO_DATABASE_URL ?? process.env.DATABASE_URL;
  const configuredToken = config.authToken ?? process.env.TURSO_AUTH_TOKEN;

  if (isPostgresUrl(configuredUrl)) {
    const pgPool = new Pool({ connectionString: configuredUrl });
    const pgDb = drizzlePg(pgPool, { schema: pgSchema });
    return {
      dialect: 'postgres',
      client: undefined as unknown as Client,
      pgPool,
      // 런타임에서 PG 스키마와 SQLite 스키마는 동일 컬럼/프로퍼티 계약을 공유한다.
      db: pgDb as unknown as LibSQLDatabase<typeof schema>,
      pgDb,
      async initialize() {
        const sqlPath = resolve(process.cwd(), 'db/migrations/001_pm_postgres_schema.sql');
        const ddl = readFileSync(sqlPath, 'utf8');
        await pgPool.query(ddl);
      },
      async close() {
        await pgPool.end();
      },
    };
  }

  if (process.env.NODE_ENV === 'production' && (!configuredUrl || !configuredToken)) {
    throw new Error('TURSO_DATABASE_URL (or DATABASE_URL) and TURSO_AUTH_TOKEN are required for writable production state');
  }
  const url = configuredUrl ?? 'file:local.db';
  const authToken = configuredToken;
  const client = createClient({ url, ...(authToken ? { authToken } : {}) });
  const db = drizzleLibsql(client, { schema });

  return {
    dialect: 'sqlite',
    client,
    db,
    async initialize() {
      await client.executeMultiple(schemaDdl);
      const alterColumns = [
        "ALTER TABLE projects ADD COLUMN company_code TEXT NOT NULL DEFAULT 'AX'",
        'ALTER TABLE projects ADD COLUMN dept_code TEXT',
        'ALTER TABLE projects ADD COLUMN owner_emp_no TEXT',
        'ALTER TABLE projects ADD COLUMN mdm_item_code TEXT',
      ];
      for (const sql of alterColumns) {
        try {
          await client.execute(sql);
        } catch {
          // 이미 컬럼이 존재하면 무시한다.
        }
      }
    },
    async close() {
      client.close();
    },
  };
}
