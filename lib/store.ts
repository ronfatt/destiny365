import { createClient } from "@supabase/supabase-js";
import type { State } from "./state";
export const remote =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            // Opt out of React GET memoization as well as Next's data cache. Generation
            // reads the same catalog repeatedly after publishing each batch.
            fetch: (url, init) =>
              fetch(url, {
                ...init,
                cache: "no-store",
                signal: init?.signal ?? new AbortController().signal,
              }),
          },
        },
      )
    : null;
async function sqlite() {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(
    process.env.VERCEL ? "/tmp/destiny-demo.sqlite" : "demo.sqlite",
  );
  db.exec(
    "pragma busy_timeout=3000;create table if not exists sessions(id text primary key, body text, revision integer)",
  );
  return db;
}
export async function read<T = State>(
  id: string,
): Promise<{ body: T; revision: number } | null> {
  if (remote) {
    const { data, error } = await remote
      .from("app_sessions")
      .select("body,revision")
      .eq("id", id)
      .maybeSingle();
    if (error) throw Error();
    return data;
  }
  const db = await sqlite();
  try {
    const row = db.prepare("select * from sessions where id=?").get(id);
    return row
      ? { body: JSON.parse(String(row.body)), revision: Number(row.revision) }
      : null;
  } finally {
    db.close();
  }
}
export async function write<T = State>(id: string, body: T, rev: number) {
  if (remote) {
    const table = remote.from("app_sessions");
    const { data, error } = await (
      rev
        ? table
            .update({ body, revision: rev + 1 })
            .eq("id", id)
            .eq("revision", rev)
        : table.insert({ id, body, revision: 1 })
    ).select("id");
    if (error || !data.length) throw Error();
    return;
  }
  const db = await sqlite();
  try {
    const row = db
      .prepare(
        "insert into sessions values(?,?,?) on conflict(id) do update set body=excluded.body,revision=excluded.revision where sessions.revision=?",
      )
      .run(id, JSON.stringify(body), rev + 1, rev);
    if (!row.changes) throw Error();
  } finally {
    db.close();
  }
}
