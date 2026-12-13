import { useState } from "react";
import { ArrowUp, ChevronLeft } from "lucide-react";
import {
  type Step,
  type Birth,
  blankBirth,
  ask,
  invitation,
  hours,
  cities,
  readDate,
  readTime,
  digits,
} from "../lib/birth-talk";
import { year } from "../lib/guide";
export type Interview = {
  step: Step;
  topic: string;
  value: Birth;
  previous?: Interview;
  echo?: string;
  problem?: string;
};
export const birthPrompt = (i: Interview) =>
  i.step === "offer"
    ? invitation[i.topic as keyof typeof invitation] || ask.offer
    : ask[i.step];
export function begin(
  topic: string,
  step: Step = "offer",
  value: Birth = blankBirth,
): Interview {
  return { step, topic, value };
}
export default function BirthTalk({
  name,
  current,
  update,
  skip,
  confirm,
  hasChart,
  ai,
  busy,
  error,
}: {
  name: string;
  current: Interview;
  update: (i: Interview) => void;
  skip: () => void;
  confirm: (v: Birth | null) => void;
  hasChart: boolean;
  ai: boolean;
  busy: boolean;
  error: string;
}) {
  const [input, I] = useState("");
  const { step, value: v } = current;
  const next = (step: Step, echo: string, value = v) => {
    I("");
    update({ ...current, step, value, echo, previous: current, problem: "" });
  };
  const bad = (problem: string) => update({ ...current, problem });
  function answer(raw: string) {
    if (!raw.trim() || busy) return;
    const x = raw.trim(),
      s = digits(x);
    if (step === "offer") {
      if (x === "用已有档案") return confirm(null);
      return next("calendar", "好，按我的生日看");
    }
    if (step === "calendar")
      return next("year", x, { ...v, lunar: x.startsWith("农") });
    if (
      step === "year" &&
      /^(?:我在|我是)?(?:19|20)\d\d年?(?:生的|出生|生)?$/.test(s)
    ) {
      const y = s.match(/\d{4}/)![0];
      if (+y < 1901 || +y > new Date().getFullYear())
        return bad("这个年份好像不对，可以再告诉我一次吗？");
      return next("date", y + " 年", { ...v, birth: y });
    }
    if (step === "date" || step === "year") {
      const d = readDate(x, v);
      if (!d)
        return bad(
          step === "year"
            ? "告诉我四位数年份就好，比如 1991。"
            : "这个日期好像不对，再看看月份和日子好吗？",
        );
      return next(
        "time",
        (d.lunar ? "农历 " : "公历 ") + (d.leap ? "闰月 " : "") + d.birth,
        d,
      );
    }
    if (step === "time" || step === "hours") {
      if (x === "我只记得时辰" || x === "子时") return next("hours", x);
      const t = readTime(x);
      if (!t) return bad("可以说「下午三点半」或「申时」，也可以选不知道。");
      return next("zone", x, { ...v, ...t });
    }
    if (step === "zone") {
      const tz = cities[x] || x;
      try {
        if (!tz.includes("/")) throw Error();
        new Intl.DateTimeFormat("zh-CN", { timeZone: tz });
      } catch {
        return bad(
          "没认出这个地方。可以输入附近大城市的时区，比如 Asia/Tokyo。",
        );
      }
      return next(v.time ? "sex" : "review", x, { ...v, tz });
    }
    if (step === "sex")
      return next("review", x, {
        ...v,
        sex: x === "男" || x === "女" ? x : "",
      });
    if (step === "review") return confirm(v);
  }
  const options: Record<Step, string[]> = {
    offer: [
      ...(hasChart ? ["用已有档案"] : []),
      hasChart ? "这次用另一个生日" : "好，按我的生日看",
    ],
    calendar: ["公历（阳历）", "农历（阴历）"],
    year: [],
    date: [],
    time: ["我只记得时辰", "不知道出生时间"],
    hours: [...hours, "不知道出生时间"],
    zone: ["马来西亚", "新加坡", "中国大陆", "香港", "台湾", "东马"],
    sex: ["男", "女", "这项先跳过"],
    review: ["确认，看看我的" + year + "年"],
  };
  const placeholder: Partial<Record<Step, string>> = {
    year: "比如 1991，也可以说完整生日",
    date: v.lunar ? "比如 八月十五，闰月请写闰" : "比如 6月17日",
    time: "比如 15:30 或 下午三点半",
    zone: "其他城市或时区，如 Asia/Tokyo",
  };
  return (
    <div className="birthTalk">
      {current.echo && <div className="mineLine">{current.echo}</div>}
      <div className="masterWords" aria-live="polite">
        {birthPrompt(current)}
      </div>
      {step === "offer" && (
        <p>
          只在这段对话里使用，不改写档案。
          {ai ? "提供给 AI 的只有推算结果和本次对话。" : ""}
        </p>
      )}
      {step === "review" && (
        <>
          <div className="birthReview">
            {v.lunar ? "农历" : "公历"} {v.birth} {v.leap ? "（闰月）" : ""} ·{" "}
            {v.time
              ? v.approximate
                ? hours[Math.floor((+v.time.slice(0, 2) + 1) / 2)]
                : v.time
              : "时间未知"}
            <br />
            {Object.keys(cities).find((k) => cities[k] === v.tz) || v.tz}{" "}
            {v.sex && " · " + v.sex}
          </div>
          <p>
            {!v.time
              ? "没有时辰，我会略过时柱和个人宫位。"
              : !v.sex
                ? "没选性别，我会略过个人宫位。"
                : v.approximate
                  ? "按所选时辰估算，不当作精确分钟。"
                  : "会按出生地当时的当地时间排盘。"}
            原始资料仅供本站本次排盘{ai ? "，只把推算结果交给 AI 解读" : ""}。
          </p>
        </>
      )}
      {(current.problem || error) && (
        <p role="alert">{current.problem || error}</p>
      )}
      {placeholder[step] && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            answer(input);
          }}
        >
          <input
            key={step}
            autoComplete="off"
            maxLength={72}
            aria-label={"回复" + name}
            value={input}
            onChange={(e) => I(e.target.value)}
            placeholder={placeholder[step]}
          />
          <button aria-label="发送" disabled={!input.trim() || busy}>
            <ArrowUp />
          </button>
        </form>
      )}
      <div className={"replies " + (step === "hours" ? "birthHours" : "")}>
        {options[step].map((x) => (
          <button key={x} disabled={busy} onClick={() => answer(x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="sanLinks">
        {current.previous && (
          <button
            disabled={busy}
            onClick={() => {
              I("");
              update({ ...current.previous!, problem: "" });
            }}
          >
            <ChevronLeft />
            上一步
          </button>
        )}
        {step === "review" && (
          <button
            disabled={busy}
            onClick={() => update(begin(current.topic, "calendar"))}
          >
            重新说一次
          </button>
        )}
        <button disabled={busy} onClick={skip}>
          先按生肖聊
        </button>
      </div>
    </div>
  );
}
