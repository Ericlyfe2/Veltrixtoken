/**
 * Applies every .sql file in db/migrations in name order, once each.
 * Usage: node scripts/db-migrate.mjs
 * Reads DATABASE_URL_UNPOOLED (direct connection) or DATABASE_URL from .env.local.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const root = path.resolve(import.meta.dirname, "..");

async function loadEnv() {
  try {
    const text = await readFile(path.join(root, ".env.local"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
    }
  } catch {
    /* no .env.local: use the real environment */
  }
}

await loadEnv();

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const dir = path.join(root, "db", "migrations");
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
const client = new pg.Client({ connectionString: url });
await client.connect();

await client.query(
  "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
);
const { rows } = await client.query("select name from schema_migrations");
const applied = new Set(rows.map((r) => r.name));

for (const file of files) {
  if (applied.has(file)) {
    console.log(`skip  ${file}`);
    continue;
  }
  const sql = await readFile(path.join(dir, file), "utf8");
  await client.query("begin");
  try {
    await client.query(sql);
    await client.query("insert into schema_migrations (name) values ($1)", [file]);
    await client.query("commit");
    console.log(`apply ${file}`);
  } catch (error) {
    await client.query("rollback");
    console.error(`FAILED ${file}:`, error.message);
    await client.end();
    process.exit(1);
  }
}

const check = await client.query(
  "select (select count(*) from members) as members, (select count(*) from packages) as packages, (select count(*) from settings) as settings",
);
console.log("tables ok:", check.rows[0]);
await client.end();
