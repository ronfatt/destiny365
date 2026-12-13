import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Temporal } from "@js-temporal/polyfill";
if (process.env.SUPABASE_URL || process.env.VERCEL)
  throw Error("Use an isolated local database");
process.chdir(await mkdtemp(join(tmpdir(), "daily-")));
delete process.env.OPENAI_API_KEY;
process.env.OPENAI_MODEL = "test-only";
import daily from "../lib/daily.ts";
import editor from "../lib/editor.ts";
import engine from "../lib/engines.ts";
import content from "../lib/content.ts";
import lib from "../lib/reading.ts";
const date = engine.today();
const tomorrow = Temporal.PlainDate.from(date).add({ days: 1 }).toString();
let calls = 0;
function article(sign) {
  const i = content.signs.indexOf(sign);
  const x = lib.reading(i, engine.calendar(date, i));
  x.areas.love.action =
    "「" + x.areas.love.action.replace(/[「」]/g, "") + "」";
  return {
    sign,
    title: x.title,
    body: x.summary,
    areas: x.areas,
    tip: x.today.text,
  };
}
const writer = async (instructions, input, cfg) => {
  calls++;
  const task = JSON.parse(input);
  assert.equal(cfg.model, "test-only");
  assert(!/journal|profile|messages|birthday|email/.test(input));
  assert.equal(task.assignments.length, 2);
  if (calls > 1) assert(task.avoid.length > 0);
  return {
    articles: task.assignments.map((a) => article(a.sign)),
    tokens: 425,
  };
};
await editor.edit("Admin", "test", "generate", 7);
assert.equal((await daily.generateDaily(date, "test", writer)).created, 0);
assert.equal(calls, 0);
process.env.OPENAI_API_KEY = "mock-only";
const concurrent = await Promise.all([
  daily.generateDaily(date, "test", writer),
  daily.generateDaily(date, "test", writer),
]);
assert.equal(
  concurrent.reduce((sum, x) => sum + x.created, 0),
  12,
  JSON.stringify(concurrent),
);
assert.equal(calls, 6);
assert.equal((await daily.dailyStatus(date)).tokens, 2550);
const db = (await editor.catalog()).body;
for (let i = 0; i < 12; i++) {
  const info = lib.reading(i, editor.published(db, date, i));
  assert(info.generated);
  assert.deepEqual(info.areas, article(content.signs[i]).areas);
  assert.equal(info.summary, article(content.signs[i]).body);
}
await daily.generateDaily(date, "test", writer);
assert.equal(calls, 6);
const old = article("鼠");
assert(daily.eligible({ status: "published", ai: { version: "daily-zh-v1" } }));
assert(!daily.eligible({ status: "archived", ai: { version: "daily-zh-v1" } }));
assert(!daily.eligible({ status: "published", theme: "人工审核" }));
assert(!daily.quality({ ...old, areas: undefined }, []));
assert(!daily.quality({ ...old, tip: "主动承担团队任务，展现可靠性。" }, []));
const unsafe = structuredClone(old);
unsafe.areas.health.action = "今晚一定会生病，必须吃药。";
assert(!daily.quality(unsafe, []));
const clone = structuredClone(article("牛"));
clone.areas.wealth = old.areas.wealth;
assert(!daily.quality(clone, [old]));
assert(!daily.quality({ ...old, title: "换个说法试试看" }, [old]));
assert(!daily.quality({ ...old, tip: "只要付费，你今天就一定会发财。" }, []));
const manual = {
  date: tomorrow,
  sign: 0,
  status: "draft",
  theme: "编辑写下的标题",
  action: "编辑的建议",
};
await editor.edit("Editor", "test", "change", manual);
const second = await daily.generateDaily(tomorrow, "test", async (_, input) => {
  const task = JSON.parse(input);
  assert(!task.assignments.some((a) => a.sign === "鼠"));
  assert(task.avoid.length > 0);
  return {
    articles: task.assignments.map((a) =>
      a.sign === "虎"
        ? {
            ...article("虎"),
            body:
              "新的开头让你看看。" +
              article("龙").body.slice(0, 60) +
              article("牛").body.slice(0, 70),
          }
        : article(a.sign),
    ),
    tokens: 99,
  };
});
assert.equal(second.created, 0);
const future = (await editor.catalog()).body;
assert.equal(future.entries[tomorrow + "-0"].theme, manual.theme);
assert(!editor.published(future, tomorrow, 1).article);
console.log(
  "Daily generation: concurrent requests, 12 signs, no-key fallback, deduplication, quota records and editorial overrides passed",
);

import provider from "../lib/provider.ts";
const cfg = (await provider.settings()).body.current;
await Promise.all(
  ["test-a", "test-b", "test-c"].map((id) => provider.reserve(id, cfg, true)),
);
await assert.rejects(provider.reserve("test-a", cfg, true), /已预留额度/);
await assert.rejects(
  provider.reserve("test-d", { ...cfg, daily: 1 }, true),
  /今日请求额度已用完/,
);
const futureDate = Temporal.PlainDate.from(date).add({ days: 2 }).toString();
const failed = await daily.generateDaily(futureDate, "test", async () => {
  throw Error("fake upstream");
});
assert.equal(failed.created, 0);
const retry = await daily.generateDaily(
  futureDate,
  "test",
  async (_, input) => {
    const { assignments } = JSON.parse(input);
    return {
      articles: assignments.map(({ sign }) => {
        const x = article(sign);
        return {
          ...x,
          title: x.work.slice(0, 10),
          body: x.work + x.money + x.rest + x.summary,
          tip: x.love,
        };
      }),
      tokens: 30,
    };
  },
);
assert.equal(retry.created, 0); // recycled copy rejected even when sections move
console.log("Concurrent quotas and recovery checks passed");

import sage from "../lib/mentor.ts";
assert.equal(sage.annualWording("今年留意合作。"), "这一年留意合作。");
const narrow = sage.frame(
  sage.validate({
    text: "你看过最近一张订单吗？",
    options: ["看过", "还没有"],
    action: "核对到账金额",
  }),
  { q: "面店利润越来越薄", history: [] },
);
assert(narrow.text.includes(String(content.yearData.year)));
const follow = sage.frame(
  sage.validate({
    text: "算一算平台抽成吧。",
    options: [],
    action: "找出顾客电话",
  }),
  { history: [{ text: narrow.text, q: "利润薄" }], q: "平台费" },
);
assert.match(follow.text, /事业|财运/);
assert(!follow.action.includes("电话"));
const bakery = sage.frame(
  sage.validate({
    text: "羊年讲重新定位。你希望同事看到哪一部分？",
    options: [],
    action: "记录你的工作成果",
  }),
  { q: "我在面包店上班", history: [] },
);
assert.equal(bakery.text.match(/重新定位/g)?.length, 1);
assert(!bakery.text.includes("生意"));

import readingEngine from "../lib/fortune.ts";
const question = { q: "这次修车让我很担心存钱", history: [] };
const base = readingEngine.fortune(question);
assert.equal(base.topic, "财运");
assert.deepEqual(
  base.factors.map((x) => x.key),
  ["bazi", "ziwei", "iching", "number", "tarot"],
);
assert.match(base.factors[0].value, /丁未.*未未/);
assert.match(base.factors[1].value, /太阴化禄、天同化权、天机化科、巨门化忌/);
assert.match(base.factors[2].value, /地泽临/);
assert.match(base.factors[3].value, /11 \/ 2/);
assert.match(base.factors[4].value, /正义、女祭司/);
const after = {
  q: "那我接下来呢？",
  history: [{ q: question.q, text: "2027 年，财运里值得关注的是守财。" }],
};
const continued = readingEngine.fortune(after);
assert.equal(continued.topic, "财运");
assert.notEqual(base.line, continued.line);
assert.deepEqual(
  sage.guideInput(after, date, continued).reading.factors,
  base.factors,
);
const unknownTime = engine.chart(
  { ...engine.initial, birth: "1991-10-10" },
  date,
);
const partial = readingEngine.fortune(question, { chart: unknownTime });
assert.match(partial.limits, /时辰未知/);
assert.doesNotMatch(partial.factors[1].value, /本命/);
assert.match(partial.factors[0].value, /日干/);
const known = engine.chart(
  { ...engine.initial, birth: "1991-10-10", time: "15:10", sex: "男" },
  date,
);
const personal = readingEngine.fortune(question, {
  chart: known,
  card: { id: 8, rev: true },
  lines: [6, 7, 8, 9, 6, 9],
});
assert.match(personal.factors[1].value, /本命/);
assert.match(personal.factors[2].value, /6 7 8 9 6 9/);
assert.match(personal.factors[4].value, /力量逆位/);
assert(
  personal.factors[3].value.endsWith(
    "个人年 " +
      engine.numerology(known.date, base.year + "-07-01").个人年.value,
  ),
);
assert(!JSON.stringify(personal).includes(known.date));
for (const bad of [
  "这次修车花了多少？",
  "还剩下多少存款？",
  "修车花了大半积蓄，还剩不多",
  "修车来得突然",
]) {
  assert.throws(() =>
    sage.validate({ text: "你想看财运吗？", action: "", options: [bad] }),
  );
}
console.log(
  "Annual fusion, follow-ups, permission boundaries and expense prompts passed",
);
const savings = readingEngine.savingsRoute(question, base);
const deeper = {
  q: savings.options[0],
  history: [{ q: question.q, text: savings.reading }],
};
const next = readingEngine.savingsRoute(deeper, readingEngine.fortune(deeper));
assert.notEqual(next.reading, savings.reading);
assert.notEqual(next.action, savings.action);
assert.match(next.reading, /接得上/);
assert.match(savings.reading, /财运/);
for (const q of next.options) {
  const followup = { q, history: deeper.history };
  assert.notEqual(
    readingEngine.savingsRoute(followup, readingEngine.fortune(followup))
      .reading,
    next.reading,
  );
}
