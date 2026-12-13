import type { Profile } from "./engines";
import { year } from "./guide";
export type Birth = Pick<
  Profile,
  "birth" | "time" | "approximate" | "tz" | "sex" | "lunar" | "leap"
>;
export const invitation = {
  事业与工作:
    "有的人想争取机会，有的人更想换个走法。要不要让我结合你的生日，看看" +
    year +
    " 年，事业上哪一步值得先走？",
  爱情与婚姻:
    "感情里，有时要向前走一步，有时要给自己一点空间。愿意告诉我生日，让我陪你看看" +
    year +
    " 年的感情节奏吗？",
  财富与生意:
    "说到钱，你也许想多一份进账，也许更想留得住。愿意让我结合你的生日，看看" +
    year +
    " 年的财运重点吗？",
  家庭与人际:
    "有些关系值得靠近，有些地方需要多留一点空间。愿意让我结合你的生日，一起看看" +
    year +
    " 年的相处之道吗？",
  健康与生活:
    "我们可以从你的生活节奏聊起。要不要结合生日，看看" +
    year +
    " 年怎样给自己多留一点余力？",
  整体运程:
    "同一个生肖，每个人要走的路也不同。你愿意告诉我生日，让我看看" +
    year +
    " 年对你个人有什么提醒吗？",
};
export const ask = {
  offer: "愿意让我结合你的出生资料，把刚才这件事再往深处看一看吗？",
  calendar: "好，我们慢慢来。家里记下的生日，是按公历还是农历？",
  year: "你是哪一年出生的？先告诉我年份就好。",
  date: "那一年，你是几月几日来到这个世界的？",
  time: "那天，你大约几点出生？记得具体时间就告诉我，只知道时辰也可以。不记得也没关系。",
  hours: "还记得家里说的是哪个时辰吗？子时跨过午夜，我把它分开了。",
  zone: "你出生时用的是哪里的钟表时间？我想把当时的时差也算进去。",
  sex: "如果你愿意，我还可以看看个人宫位。传统排盘需要一个性别参数，你想用哪一个？跳过也能继续。",
  review:
    "谢谢你告诉我。我们一起核对一遍，没记错的话，我就从你关心的事开始看。",
};
export type Step = keyof typeof ask;
export const pad = (x: number) => String(x).padStart(2, "0");
export const hours = Array.from(
  "子丑寅卯辰巳午未申酉戌亥子",
  (x, i) =>
    (i === 0 ? "早" : i === 12 ? "晚" : "") +
    x +
    "时 " +
    pad(Math.max(0, i * 2 - 1)) +
    ":00–" +
    pad(Math.min(23, i * 2)) +
    ":59",
);
export const cities: Record<string, string> = {
  马来西亚: "Asia/Kuala_Lumpur",
  吉隆坡: "Asia/Kuala_Lumpur",
  槟城: "Asia/Kuala_Lumpur",
  柔佛: "Asia/Kuala_Lumpur",
  东马: "Asia/Kuching",
  沙巴: "Asia/Kuching",
  砂拉越: "Asia/Kuching",
  新加坡: "Asia/Singapore",
  中国大陆: "Asia/Shanghai",
  北京: "Asia/Shanghai",
  上海: "Asia/Shanghai",
  广州: "Asia/Shanghai",
  深圳: "Asia/Shanghai",
  香港: "Asia/Hong_Kong",
  台湾: "Asia/Taipei",
  台北: "Asia/Taipei",
  澳门: "Asia/Macau",
  曼谷: "Asia/Bangkok",
  东京: "Asia/Tokyo",
  伦敦: "Europe/London",
  纽约: "America/New_York",
  悉尼: "Australia/Sydney",
  洛杉矶: "America/Los_Angeles",
  温哥华: "America/Vancouver",
  雅加达: "Asia/Jakarta",
  首尔: "Asia/Seoul",
};
export const blankBirth: Birth = {
  birth: "",
  time: "",
  sex: "",
  tz: "",
  lunar: false,
  leap: false,
  approximate: false,
};
export function digits(raw: string) {
  return raw
    .normalize("NFKC")
    .replace(/\s/g, "")
    .replace(/初/g, "")
    .replace(/廿/g, "二十")
    .replace(/正月/g, "一月")
    .replace(/腊月/g, "十二月")
    .replace(/冬月/g, "十一月")
    .replace(/[零〇一二三四五六七八九两]/g, (x) =>
      String(
        "零一二三四五六七八九".indexOf(
          x === "两" ? "二" : x === "〇" ? "零" : x,
        ),
      ),
    )
    .replace(/(\d)?十(\d)?/g, (_, a, b) => (a || "1") + (b || "0"));
}
export function birthLike(raw: string) {
  return /(?:19|20)\d{2}(?:年|[-./])(?:闰)?\d{1,2}(?:月|[-./])\d{1,2}|(?:19|20)\d{6}|(?:生日|出生|生于|生辰|生在|生的).*(?:\d{2}|时辰)|(?:19|20)\d{2}年?(?:生|出生)|^19\d\d年?$/.test(
    digits(raw),
  );
}
export function readDate(raw: string, base: Birth) {
  const s = digits(raw);
  const m =
    s.match(
      /(?:(19\d{2}|20\d{2})(?:年|[-./]))?(闰?)(\d{1,2})(?:月|[-./])(\d{1,2})(?:日|号)?/,
    ) || s.match(/^(19\d{2}|20\d{2})()(\d{2})(\d{2})$/);
  if (!m) return;
  const y = Number(m[1] || base.birth.slice(0, 4)),
    mo = Number(m[3]),
    d = Number(m[4]);
  const lunar = /农历|阴历|闰/.test(s) || (!/公历|阳历/.test(s) && base.lunar);
  if (
    y < 1901 ||
    y > new Date().getFullYear() ||
    mo < 1 ||
    mo > 12 ||
    d < 1 ||
    d > (lunar ? 30 : new Date(Date.UTC(y, mo, 0)).getUTCDate())
  )
    return;
  return {
    ...base,
    lunar,
    leap: !!m[2],
    birth: y + "-" + pad(mo) + "-" + pad(d),
  };
}
export function readTime(raw: string) {
  const s = digits(raw);
  if (/记不|不清楚|不知道|不确定|不记得|跳过|未知/.test(s))
    return { time: "", approximate: false };
  const h = hours.findIndex(
    (x) => x === raw || s === x.split(" ")[0] || s + "时" === x.split(" ")[0],
  );
  if (h >= 0)
    return { time: pad(Math.min(h * 2, 23)) + ":00", approximate: true };
  if (s.includes("子时")) return;
  const m = s.match(
    /^(?:大约|大概|约|我是)?(凌晨|早上|上午|下午|晚上|傍晚|中午|半夜)?(\d{1,2})(?:[:点时](半|\d{1,2})?分?)?(?:左右|出生|生的)?$/,
  );
  if (!m) return;
  let hour = +m[2];
  const minute = m[3] === "半" ? 30 : Number(m[3] || 0);
  if (hour > 23 || minute > 59 || /[:：]$/.test(s)) return;
  if (/下午|晚上|傍晚|中午/.test(m[1]) && hour < 12) hour += 12;
  if (/凌晨|半夜|晚上/.test(m[1]) && +m[2] === 12) hour = 0;
  return {
    time: pad(hour) + ":" + pad(minute),
    approximate: !m[3] || /约|大概|左右/.test(s),
  };
}
