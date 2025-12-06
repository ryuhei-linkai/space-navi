import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import dotenv from 'dotenv';

dotenv.config();

// Cloud SQLソケット接続の処理
let client: ReturnType<typeof postgres>;

if (process.env.PGHOST && process.env.PGHOST.startsWith('/cloudsql/')) {
  // Cloud SQL Unix socket接続 - オプションオブジェクトとして渡す
  client = postgres({
    host: process.env.PGHOST,
    database: process.env.PGDATABASE || 'navi',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD,
    ssl: false, // Unix socketではSSLは不要
  });
} else if (process.env.POSTGRES_URL) {
  // 通常のURL形式
  client = postgres(process.env.POSTGRES_URL);
} else if (process.env.DATABASE_URL) {
  // DATABASE_URLフォールバック
  client = postgres(process.env.DATABASE_URL);
} else {
  throw new Error('Database connection environment variables are not set');
}

export { client };
export const db = drizzle(client, { schema });
