import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import lib from "../lib/editor.ts";
import calendar from "../lib/engines.ts";
const { edit, published } = lib;
if (process.env.SUPABASE_URL)
  throw Error("Only run this test with local SQLite");
process.chdir(await mkdtemp(join(tmpdir(), "destiny-test-")));
let store = await edit("Admin", "test", "generate", 7);
assert.equal(store.audit.length, 84);
store = await edit("Admin", "test", "generate", 7);
assert.equal(store.audit.length, 84);
await assert.rejects(edit("Editor", "test", "prices", [1, 1, 1]));
const date = calendar.today(),
  draft = {
    date,
    sign: 3,
    theme: "澄清期待",
    action: "写一封信",
    status: "review",
  };
await edit("Editor", "test", "change", draft);
draft.status = "published";
await assert.rejects(edit("Editor", "test", "change", draft));
store = await edit("Reviewer", "test", "change", draft);
assert.equal(published(store, date, 3).theme, draft.theme);
draft.status = "archived";
store = await edit("Reviewer", "test", "change", draft);
assert(!published(store, date, 3).edited);
console.log("Editor, Reviewer and idempotency checks passed");
