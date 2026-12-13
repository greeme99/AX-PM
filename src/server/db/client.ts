import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';

import { schema, schemaDdl } from './schema';

export interface DatabaseConfig {
  url?: string;
  authToken?: string;
}

export interface AppDatabase {
  client: Client;
  db: LibSQLDatabase<typeof schema>;
  initialize(): Promise<void>;
  close(): Promise<void>;
}

export function createDatabase(config: DatabaseConfig = {}): AppDatabase {
  const configuredUrl = config.url ?? process.env.TURSO_DATABASE_URL ?? process.env.DATABASE_URL;
  const configuredToken = config.authToken ?? process.env.TURSO_AUTH_TOKEN;
  if (process.env.NODE_ENV === 'production' && (!configuredUrl || !configuredToken)) {
    throw new Error('TURSO_DATABASE_URL (or DATABASE_URL) and TURSO_AUTH_TOKEN are required for writable production state');
  }
  const url = configuredUrl ?? 'file:local.db';
  const authToken = configuredToken;
  const client = createClient({ url, ...(authToken ? { authToken } : {}) });
  const db = drizzle(client, { schema });

  return {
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
