import { Solar, Lunar } from "lunar-typescript";
import { astro } from "iztro";
import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { actions, branches, relation, themes, signs } from "./content";
export const zone = "Asia/Kuala_Lumpur";
export const today = (tz = zone) => Temporal.Now.plainDateISO(tz).toString();
export const profile = z.object({
  nick: z.string().trim().max(24),
  birth: z.string().max(10),
  lunar: z.boolean(),
  leap: z.boolean(),
  approximate: z.boolean().optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$|^$/),
  tz: z.string().max(64),
  sex: z.enum(["", "男", "女"]),
  topic: z.string().max(60),
  sign: z.number().int().min(0).max(11),
  late: z.boolean(),
});
export type Profile = z.infer<typeof profile>;
export const initial: Profile = {
  nick: "",
  birth: "",
  lunar: false,
  leap: false,
  time: "",
  tz: zone,
  sex: "",
  topic: "",
  sign: 7,
  late: false,
};
export function numerology(date: string, now: string, master = true) {
  const digits = (v: number) => [...String(v)].map(Number);
  function reduce(...args: number[]) {
    const steps = [args.join(" + ")];
    let n = args.reduce((a, b) => a + b);
    while (n > 9 && !(master && [11, 22, 33].includes(n))) {
      steps.push(String(n), digits(n).join(" + "));
      n = digits(n).reduce((a, b) => a + b);
    }
    return { value: n, formula: [...steps, n].join(" = ") };
  }
  const [y, m, d] = date.split("-").map(Number),
    [a, b, c] = now.split("-").map(Number);
  const year = reduce(m, d, ...digits(a)),
    month = reduce(year.value, b);
  return {
    生命路径: reduce(...digits(y), ...digits(m), ...digits(d)),
    生日数: reduce(d),
    个人年: year,
    个人月: month,
    个人日: reduce(month.value, c),
  };
}
const cache = new Map<string, ReturnType<typeof computeDay>>();
export function calendar(date: string, sign: number) {
  const key = [date, sign, "zh-CN", "v1"].join("/");
  if (!cache.has(key)) {
    if (cache.size >= 2048) cache.delete(cache.keys().next().value!);
    cache.set(key, computeDay(date, sign));
  }
  return cache.get(key)!;
}
function computeDay(date: string, sign: number) {
  const day = Temporal.PlainDate.from(date),
    l = Solar.fromYmdHms(day.year, day.month, day.day, 12, 0, 0).getLunar();
  const gz = l.getDayInGanZhi(),
    month = l.getMonthInGanZhiExact(),
    index = branches.indexOf(gz[1]);
  const i = (index + sign + branches.indexOf(month[1])) % 12;
  return {
    date,
    week: "一二三四五六日"[day.dayOfWeek - 1],
    lunar: l.getMonthInChinese() + "月" + l.getDayInChinese(),
    jie: l.getPrevJieQi().getName(),
    term: l.getJieQi(),
    gz,
    month,
    year: l.getYearInGanZhiExact(),
    rel: relation(sign, index),
    theme: themes[i],
    action: actions[i],
    hex: (Math.floor(Date.parse(date) / 86400000) + sign + 64000) % 64,
  };
}
export function chart(p: Profile, now: string) {
  if (!p.birth) return null;
  const [y, m, d] = p.birth.split("-").map(Number);
  if (!(y >= 1901 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31))
    throw Error();
  const date = p.lunar
    ? Lunar.fromYmd(y, p.leap ? -m : m, d)
        .getSolar()
        .toYmd()
    : Temporal.PlainDate.from(p.birth).toString();
  if (date > now) throw Error();
  const local = Temporal.PlainDateTime.from(date + "T" + (p.time || "12:00"));
  const stamp = local.toZonedDateTime(p.tz, { disambiguation: "reject" });
  const solar = (v: Temporal.PlainDateTime) =>
    Solar.fromYmdHms(v.year, v.month, v.day, v.hour, v.minute, 0).getLunar();
  const l = solar(local),
    e = l.getEightChar();
  e.setSect(p.late ? 1 : 2);
  const cn = (v: Temporal.PlainDateTime) =>
    solar(
      v.toZonedDateTime(p.tz).withTimeZone("Asia/Shanghai").toPlainDateTime(),
    );
  const range = p.time && p.approximate;
  const start = cn(
      local.with({
        hour: range
          ? Math.max(0, local.hour % 2 ? local.hour : local.hour - 1)
          : 0,
        minute: 0,
      }),
    ),
    end = cn(
      local.with({
        hour: range
          ? Math.min(23, local.hour === 0 ? 0 : local.hour + (local.hour % 2))
          : 23,
        minute: 59,
      }),
    ),
    at = cn(local);
  const pillars = [
    (p.time && !p.approximate) ||
    start.getYearInGanZhiExact() === end.getYearInGanZhiExact()
      ? at.getYearInGanZhiExact()
      : null,
    (p.time && !p.approximate) ||
    start.getMonthInGanZhiExact() === end.getMonthInGanZhiExact()
      ? at.getMonthInGanZhiExact()
      : null,
    !p.time && p.late ? null : e.getDay(),
    p.time ? e.getTime() : null,
  ];
  const details = [
    [
      e.getYear(),
      e.getYearWuXing(),
      e.getYearHideGan(),
      e.getYearNaYin(),
      e.getYearShiShenGan(),
      e.getYearShiShenZhi(),
    ],
    [
      e.getMonth(),
      e.getMonthWuXing(),
      e.getMonthHideGan(),
      e.getMonthNaYin(),
      e.getMonthShiShenGan(),
      e.getMonthShiShenZhi(),
    ],
    [
      e.getDay(),
      e.getDayWuXing(),
      e.getDayHideGan(),
      e.getDayNaYin(),
      "日主",
      e.getDayShiShenZhi(),
    ],
    [
      e.getTime(),
      e.getTimeWuXing(),
      e.getTimeHideGan(),
      e.getTimeNaYin(),
      e.getTimeShiShenGan(),
      e.getTimeShiShenZhi(),
    ],
  ].map((row, i) =>
    row[0] === pillars[i] ? row.slice(1, pillars[2] ? 6 : 4).join(" · ") : "",
  );
  let zi = null;
  if (p.time && p.sex) {
    const a = astro.bySolar(
        date,
        Math.floor((local.hour + 1) / 2),
        p.sex,
        true,
        "zh-CN",
      ),
      h = a.horoscope(now);
    zi = {
      body: a.earthlyBranchOfBodyPalace,
      soul: a.earthlyBranchOfSoulPalace,
      flow: [h.decadal, h.yearly, h.monthly, h.daily].map(
        (v) =>
          v.name +
          " " +
          v.heavenlyStem +
          v.earthlyBranch +
          " " +
          v.mutagen.join("、"),
      ),
      palaces: a.palaces.map((q) => ({
        name: q.name,
        branch: q.earthlyBranch,
        stars: [...q.majorStars, ...q.minorStars]
          .map((s) => s.name + (s.mutagen || ""))
          .join(" · "),
        range: q.decadal.range.join("–"),
      })),
    };
  }
  return {
    date,
    offset: stamp.offset,
    sign: signs.indexOf(l.getYearShengXiao()),
    pillars,
    details,
    zi,
    numbers: numerology(date, now),
    yun:
      p.time && !p.approximate && p.sex && stamp.offset === "+08:00"
        ? e
            .getYun(p.sex === "男" ? 1 : 0)
            .getDaYun()
            .slice(1)
            .map((x) => x.getStartYear() + " " + x.getGanZhi())
        : [],
  };
}
