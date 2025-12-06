import type { Config } from 'drizzle-kit';

export default {
  schema: './lib/db/schema.ts',
  out: './lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: process.env.PGHOST && process.env.PGHOST.startsWith('/cloudsql/')
    ? {
        host: process.env.PGHOST,
        database: process.env.PGDATABASE || 'navi',
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD,
        ssl: false,
      }
    : {
        url: process.env.POSTGRES_URL!,
      },
} satisfies Config;
