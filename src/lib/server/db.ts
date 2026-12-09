/**
 * Postgres access for the server only. Uses the pooled DATABASE_URL from Neon.
 * One Pool per process, kept on globalThis so dev hot reload does not leak pools.
 */
import pg from "pg";

const { Pool } = pg;

type GlobalWithPool = typeof globalThis & { __vtPool?: pg.Pool };

export function pool(): pg.Pool {
  const g = globalThis as GlobalWithPool;
  if (!g.__vtPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    g.__vtPool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 30_000 });
  }
  return g.__vtPool;
}

export async function query<T>(text: string, params: unknown[] = []): Promise<T[]> {
  const result = await pool().query(text, params as never[]);
  return result.rows as T[];
}

export async function queryOne<T>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
