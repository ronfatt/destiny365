import assert from "node:assert/strict";
const url = process.env.TEST_URL || "http://127.0.0.1:3000";
function client() {
  let cookie = "";
  return async (op, v, code = 200) => {
    const r = await fetch(url + "/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify({ op, v }),
    });
    cookie = r.headers.get("set-cookie")?.split(";")[0] || cookie;
    assert.equal(r.status, code, op);
    return r.json();
  };
}
const a = client(),
  b = client(),
  first = await a("load");
assert.equal(
  (await a("task", "签到")).state.awards[first.day.date + "签到"],
  5,
);
assert.equal(Object.keys((await a("task", "签到")).state.awards).length, 1);
await a("task", "反思", 400);
const plan = {
  date: first.day.date,
  sign: 2,
  topic: "career",
  mode: "choose",
  action: "fake",
};
await a("plan", plan, 400);
assert(!(await b("load")).state.plans);
await a("draw", 1, 400);
await a("buy", 0);
const spread = (await a("draw", 1)).state.draws[first.day.date + "-1"];
assert.equal(new Set(spread.map((x) => x.id)).size, 3);
await a("refund");
await a("draw", 2, 400);
await a("journal", ["平静", "测试", "", "", "", ""]);
assert.equal(Object.keys((await b("load")).state.journal).length, 0);
await a("delete", first.day.date);
assert.equal(Object.keys((await a("load")).state.journal).length, 0);
for (let i = 0; i < 6; i++)
  assert.equal((await a("cast")).state.lines.length, i + 1);
assert.equal((await a("calendar", "2028-02-01")).calendar.length, 29);
assert.equal(
  (
    await a("profile", {
      ...first.state.profile,
      birth: "2000-02-29",
      time: "11:20",
      sex: "男",
    })
  ).chart.zi.palaces.length,
  12,
);
assert.equal(
  (
    await a("chat", { q: "想辞职", consent: false })
  ).state.messages[0][1].includes("专业人士"),
  true,
);
assert.equal((await fetch(url + "/api/admin", { method: "POST" })).status, 403);
assert.equal((await fetch(url + "/api/cron")).status, 403);
console.log(
  "Entitlements, records, calendar, chart, oracle and access checks passed",
);
for (const [birth, i] of [
  ["2024-02-09", 3],
  ["2024-02-10", 4],
]) {
  const r = await fetch(url + "/api/sign", {
    method: "POST",
    body: JSON.stringify({ birth }),
  });
  assert.equal((await r.json()).sign, i);
  assert.equal(r.headers.get("set-cookie"), null);
}

const guide = await a("mentor", {
  q: "营业额还行，利润越来越薄",
  history: [],
  consent: false,
});
assert.equal(guide.turn.source, "本地体验");
assert.match(guide.turn.action, /订单/);
assert.equal(
  (await a("mentor", { q: "我该停药吗", history: [], consent: true })).turn
    .source,
  "安全提醒",
);
assert(!(await a("load")).turn);
await a("mentor", { q: "", history: [] }, 400);
await a(
  "mentor",
  { q: "你好", history: Array(9).fill({ q: "", text: "" }) },
  400,
);
await a("draw", 0);
const concern = { q: "这次修车让我很担心存钱", history: [], consent: false };
const plain = await a("mentor", concern);
assert.equal(plain.turn.basis.scope, "生肖年度参考");
assert.equal(plain.turn.basis.factors.length, 5);
assert.match(plain.turn.text, /财运/);
assert.doesNotMatch(
  JSON.stringify(plain.turn),
  /还剩多少|突然|多少钱|花了大半/,
);
const extra = await a("mentor", {
  ...concern,
  cardConsent: true,
  castConsent: true,
});
assert.equal(extra.turn.basis.factors[2].name, "上次完整起卦");
assert.equal(extra.turn.basis.factors[4].name, "今天已抽的牌");
assert.equal(
  (await b("mentor", { ...concern, cardConsent: true, castConsent: true })).turn
    .basis.factors[4].name,
  "年度牌意（没有代抽）",
);
const birthTester = client();
const birthDetails = {
  lunar: false,
  leap: false,
  tz: "Asia/Kuala_Lumpur",
  sex: "女",
  approximate: false,
};
const annual = async (birth, time, consent = true) =>
  (
    await birthTester("mentor", {
      q: "事业与工作",
      history: [],
      consent: false,
      profileConsent: consent,
      birthSession: { ...birthDetails, birth, time },
    })
  ).turn;
const original = await birthTester("load");
const early = await annual("1991-06-17", "09:15"),
  late = await annual("1991-06-17", "15:30"),
  different = await annual("1991-09-22", "15:30");
for (const reading of [early, late, different]) {
  assert.equal(reading.basis.sign, "羊");
  assert.match(reading.text, /2027/);
  assert.match(reading.basis.factors[0].value, /时干/);
}
assert.notEqual(early.action, late.action);
assert.notEqual(early.text, late.text);
assert.notEqual(late.text, different.text);
assert.equal(
  (await annual("1991-06-17", "15:30", false)).basis.scope,
  "生肖年度参考",
);
const afterBirth = await birthTester("load");
assert.deepEqual(afterBirth.state.profile, original.state.profile);
assert(!JSON.stringify(afterBirth).includes("1991-06-17"));
await birthTester(
  "mentor",
  {
    q: "事业",
    history: [],
    profileConsent: true,
    birthSession: { ...birthDetails, birth: "1991-02-29", time: "" },
  },
  400,
);
console.log(
  "Session-only readings, same zodiac and different time checks passed",
);
const duo = client();
const askHost = async (q, extra = {}) =>
  duo("mentor", { history: [], q, consent: false, ...extra });
assert.equal((await askHost("我属猴，想看看事业")).turn.basis.sign, "猴");
assert.equal((await askHost("我朋友属猴")).turn.basis.sign, "羊");
const byDate = (birth, opts = {}) =>
  askHost("事业与工作", {
    profileConsent: true,
    birthSession: { ...birthDetails, birth, time: "09:15" },
    offerSwitch: true,
    ...opts,
  });
assert.equal((await byDate("1992-02-03")).turn.basis.sign, "羊");
const invite = await byDate("1992-02-04");
assert.equal(invite.handoff, 8);
assert.equal(invite.turn, undefined);
const withSheep = await byDate("1992-02-04", { offerSwitch: false, host: 7 });
const withMonkey = await byDate("1992-02-04", { offerSwitch: false, host: 8 });
assert.equal(withSheep.turn.basis.sign, "猴");
assert.deepEqual(withMonkey.turn.basis, withSheep.turn.basis);
assert.notEqual(withMonkey.turn.text, withSheep.turn.text);
assert.equal(
  (
    await byDate("1992-01-01", {
      birthSession: {
        ...birthDetails,
        birth: "1992-01-01",
        lunar: true,
        time: "",
      },
    })
  ).handoff,
  8,
);
console.log(
  "Verified both hosts, self declaration, lunar new year boundary and chart parity",
);
assert.equal((await byDate("1992-02-03", { host: 7, stated: 8 })).handoff, 7);
assert.equal(
  (await byDate("1992-02-04", { host: 7, stated: 8 })).turn.basis.sign,
  "猴",
);
