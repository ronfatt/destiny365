import test from "node:test";
import assert from "node:assert/strict";
import { calendar, chart, initial, numerology } from "./engines";
import { gua, figures, cards, relation } from "./content";
import { draw, cast } from "./random";
import zhou from "./zhou.json";
const now = "2026-12-13";
test("Gregorian New Year, Lunar New Year and Li Chun are different boundaries", () => {
  const a = chart({ ...initial, birth: "2024-02-06" }, now)!;
  assert.equal(a.sign, 3);
  assert.equal(a.pillars[0], "甲辰");
  assert.equal(a.pillars[3], null);
  assert.equal(a.zi, null);
  assert.equal(
    chart({ ...initial, birth: "2024-02-04" }, now)?.pillars[0],
    null,
  );
  assert.equal(chart({ ...initial, birth: "2024-02-10" }, now)?.sign, 4);
});
test("leap month and invalid date", () => {
  assert.equal(
    chart({ ...initial, birth: "2023-02-01", lunar: true, leap: true }, now)
      ?.date,
    "2023-03-22",
  );
  assert.throws(() => chart({ ...initial, birth: "2025-02-29" }, now));
  assert.throws(() =>
    chart(
      {
        ...initial,
        birth: "2024-03-10",
        time: "02:30",
        tz: "America/New_York",
      },
      now,
    ),
  );
});
test("late Zi and Zi Wei", () => {
  const p = {
    ...initial,
    birth: "2000-12-12",
    time: "23:10",
    sex: "女" as const,
  };
  const c = chart(p, now)!;
  assert.equal(c.zi?.palaces.length, 12);
  assert.notEqual(c.pillars[2], chart({ ...p, late: true }, now)?.pillars[2]);
  assert.equal(c.pillars[2], calendar(p.birth, 4).gz);
});
test("master numbers", () => {
  assert.equal(numerology("2000-01-11", now).生日数.value, 11);
  assert.equal(numerology("2000-01-11", now, false).生日数.value, 2);
});
test("Wen Wang order, old yin change and six texts", () => {
  assert.equal(figures.length, 64);
  assert.equal(zhou.length, 64);
  figures.forEach((x, i) => {
    assert.equal(gua(x.lines), i);
    assert.equal(zhou[i].length, 9);
  });
  assert.equal(gua([6, 8, 8, 8, 8, 8], true), 23);
  assert.equal(gua([7, 7, 8, 8, 8, 8]), 18);
  assert.equal(gua([9, 9, 9, 9, 9, 9], true), 1);
});
test("tarot, coins and relationships", () => {
  assert.equal(new Set(cards.map((c) => c.name)).size, 78);
  for (let i = 0; i < 100; i++) {
    assert.equal(new Set(draw(3).map((c) => c.id)).size, 3);
    assert.ok([6, 7, 8, 9].includes(cast()));
  }
  assert.match(relation(1, 7), /相冲/);
  assert.match(relation(6, 7), /六合/);
});
import { reading } from "./reading";
test("readings keep each sign distinct, stable and jargon free", () => {
  const readings = Array.from({ length: 12 }, (_, i) =>
    reading(i, calendar(now, i)),
  );
  for (const key of [
    "summary",
    "title",
    "work",
    "money",
    "love",
    "rest",
  ] as const) {
    assert.equal(new Set(readings.map((x) => x[key])).size, 12);
  }
  for (const k of ["career", "wealth", "love", "health"] as const) {
    assert.equal(new Set(readings.map((x) => x.areas[k].action)).size, 12);
    readings.forEach((x, i) =>
      assert.notEqual(
        x.areas[k].insight,
        reading(i, calendar("2026-12-14", i)).areas[k].insight,
      ),
    );
  }
  readings.forEach((x, i) => {
    assert.deepEqual(x, reading(i, calendar(now, i)));
    assert.doesNotMatch(
      JSON.stringify(x),
      /五维|五大命理|八字|紫微|塔罗|流年|干支/,
    );
    assert.notEqual(
      x.today.title,
      reading(i, calendar("2026-12-14", i)).today.title,
    );
  });
  const edited = {
    ...calendar(now, 1),
    edited: true,
    theme: "试试看",
    action: "喝杯茶",
  };
  assert.deepEqual(reading(1, edited).today, {
    title: "试试看",
    text: "喝杯茶",
  });
});
