import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(
  "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);",
);
await db.exec(
  await readFile("supabase/migrations/000_session_store.sql", "utf8"),
);
await db.exec(await readFile("supabase/migrations/001_destiny.sql", "utf8"));
await db.exec(
  await readFile("supabase/migrations/003_provider_reservation.sql", "utf8"),
);
await db.exec("set role service_role");
const request = async (key) =>
  (
    await db.query(
      "select public.reserve_openai_request($1,2,3,true) as result",
      [key],
    )
  ).rows[0].result;
assert.equal(await request("batch1"), "ok");
assert.equal(await request("batch1"), "duplicate");
assert.equal(await request("batch2"), "ok");
assert.equal(await request("batch3"), "daily");
await db.exec("reset role");
const { rows } = await db.query(
  "select count(*) from pg_tables where schemaname='destiny' and rowsecurity",
);
console.log(rows[0].count, "RLS tables in destiny");
await db.exec(
  "set role service_role; insert into public.app_sessions values('test','{}',1);reset role;",
);
for (const role of ["anon", "authenticated"]) {
  await db.exec("set role " + role);
  await assert.rejects(
    db.query("select * from public.app_sessions"),
    /permission denied/,
  );
  await assert.rejects(request("batch4"), /permission denied/);
  await db.exec("reset role");
}
await db.close();
