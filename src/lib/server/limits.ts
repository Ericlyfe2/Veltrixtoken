import { query, queryOne } from "./db";

/**
 * Small server-side counters for things that must not be guessed or flooded:
 * PIN attempts, deposit submissions. They live in Postgres so every instance agrees.
 */

export async function countRecent(bucket: string, windowMinutes: number): Promise<number> {
  const row = await queryOne<{ count: string }>(
    `select count(*)::text as count from rate_events
      where bucket = $1 and created_at > now() - make_interval(mins => $2)`,
    [bucket, windowMinutes],
  );
  return Number(row?.count ?? 0);
}

export async function recordEvent(bucket: string): Promise<void> {
  await query("insert into rate_events (bucket) values ($1)", [bucket]);
  // Keep the table small without a cron job.
  if (Math.random() < 0.05) {
    await query("delete from rate_events where created_at < now() - interval '1 day'");
  }
}
