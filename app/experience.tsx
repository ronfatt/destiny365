import Outlook from "./outlook";
import { reading, personalTip } from "../lib/reading";
import Reminders from "./reminders";
import { auth, Account } from "./auth";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, Star } from "lucide-react";
import {
  signs,
  names,
  gifts,
  yearData as year,
  areas,
  limits,
  xp,
} from "../lib/content";
import type { View } from "../lib/state";
import { type Call } from "./home";
import Activities from "./activities";
type Props = {
  calendarSign: number;
  panel: string;
  show: (x: string) => void;
  data: View;
  call: Call;

  guardian: (i: number) => void;
  total: number;
  lv: number;
  sign: number;
  level: string;
};
export default function Experience(props: Props) {
  const { panel, show, data, call, guardian, total, lv, sign, level } = props;
  const { state: s, day: d, chart: c } = data,
    p = s.profile;
  const [f, F] = useState(p),
    [step, next] = useState(0);
  const update = (v: Partial<typeof f>) => F({ ...f, ...v });
  const select = (
    list: string[],
    value: string,
    change: (s: string) => void,
  ) => (
    <div className="row">
      {list.map((x) => (
        <button
          key={x}
          className={value === x ? "selected" : ""}
          onClick={() => change(x)}
        >
          {x}
        </button>
      ))}
    </div>
  );
  const roster = (
    <div className="choices">
      {names.map((name, i) => (
        <button key={name} onClick={() => guardian(i)}>
          <img src={"/" + i + ".webp"} alt={name} />
          {signs[i]} · {name}
        </button>
      ))}
    </div>
  );
  function save(key: string) {
    return (
      <button onClick={() => call("save", key)}>
        <Star fill={s.saved[key] ? "#eac885" : "none"} />
        {s.saved[key] ? "取消收藏" : "收藏"}
      </button>
    );
  }
  const go = (x: string, title = x) => (
    <button onClick={() => show(x)}>
      {title}
      <ArrowRight />
    </button>
  );
  const back = <div className="row">{go("", "完成")}</div>;
  const feature = (i: number) => (
    <motion.img
      className="feature"
      initial={{ opacity: 0.2 }}
      animate={{ opacity: 1 }}
      alt={names[i]}
      src={"/" + i + ".webp"}
    />
  );
  const task = (k: keyof typeof xp) => {
    const key =
      (k === "周读"
        ? new Date(
            Date.parse(d.date) - "一二三四五六日".indexOf(d.week) * 86400000,
          )
            .toISOString()
            .slice(0, 10)
        : k === "月目标"
          ? d.date.slice(0, 7)
          : d.date) + k;
    return (
      <button
        disabled={!!s.awards[key]}
        className={s.awards[key] ? "selected" : ""}
        onClick={() => call("task", k)}
      >
        {s.awards[key] ? <Check /> : "+" + xp[k] + " XP"} {k}
      </button>
    );
  };
  const [birth, setBirth] = useState("");
  const [lookupError, lookupFail] = useState(false);
  if (panel === "查生肖")
    return (
      <>
        <h2>查查你的生肖</h2>
        <p>输入公历生日，我们会按春节的日期判断生肖。这次查询不会保存生日。</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await fetch("/api/sign", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ birth }),
              });
              if (!res.ok) throw Error();
              guardian((await res.json()).sign);
            } catch {
              lookupFail(true);
            }
          }}
        >
          <label>
            出生日期
            <input
              type="date"
              required
              min="1901-01-01"
              max={d.date}
              value={birth}
              onChange={(e) => setBirth(e.target.value)}
            />
          </label>
          <button className="primary">查看我的生肖分析</button>
          {lookupError && <p role="alert">暂时查不到，请检查日期后重试。</p>}
        </form>
      </>
    );
  const info = reading(sign, d);
  const labels: Record<string, string> = {
    命理日历: "运势日历",
    人生记录: "心情日记",
    命运博物馆: "我的收藏",
    关系探索: "相处建议",
    塔罗: "抽张牌",
    易经: "摇铜钱",
    "天机 AI": "聊一聊",
  };
  const tools = [
    "塔罗",
    "易经",
    "关系探索",
    "天机 AI",
    "天命十二章",
    "Premium",
  ];
  if (panel === "登录")
    return (
      <>
        <h2>欢迎来到命运365</h2>
        <Account />
        <p>
          本地 Demo（无持久数据库的云端预览可能丢失进度） ·
          无需注册。当前浏览器将通过游客会话保存记录。请勿在共享设备上填写敏感信息。
        </p>
        <button className="primary" onClick={() => show("开启旅程")}>
          建立我的档案
        </button>
        <div className="row">{go("选择生肖", "游客快速体验")}</div>
      </>
    );
  if (panel === "选择生肖")
    return (
      <>
        <h2>选择你的生肖</h2>
        <p>
          探索 {year.year} {year.title} · 游客无需填写出生资料
        </p>
        {roster}
      </>
    );
  if (panel === "开启旅程") {
    const titles = [
      "如何称呼你？",
      "选择出生历法",
      "你的出生日期",
      "出生时刻",
      "出生地与时区",
      "性别（可跳过）",
      "你最关注什么？",
      "确认基础档案",
    ];
    return (
      <>
        <em>STEP 0{step + 1} / 08</em>
        <h2>{titles[step]}</h2>
        {
          [
            <input
              key="nick"
              placeholder="昵称（可跳过）"
              maxLength={24}
              value={f.nick}
              onChange={(e) => update({ nick: e.target.value })}
            />,
            select(["公历", "农历"], f.lunar ? "农历" : "公历", (x) =>
              update({ lunar: x === "农历", leap: false, birth: "" }),
            ),
            <div key="date">
              {f.lunar ? (
                <>
                  <input
                    placeholder="农历 YYYY-MM-DD"
                    value={f.birth}
                    onChange={(e) => update({ birth: e.target.value })}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={f.leap}
                      onChange={(e) => update({ leap: e.target.checked })}
                    />
                    闰月
                  </label>
                </>
              ) : (
                <input
                  type="date"
                  min="1901-01-01"
                  max={d.date}
                  value={f.birth}
                  onChange={(e) => update({ birth: e.target.value })}
                />
              )}
              <p>可留空并在最后选择生肖。支持 1901 年起的日期。</p>
            </div>,
            <div key="time">
              <input
                type="time"
                value={f.approximate ? "" : f.time}
                onChange={(e) =>
                  update({ time: e.target.value, approximate: false })
                }
              />
              <select
                aria-label="传统时辰"
                value={f.approximate ? f.time : ""}
                onChange={(e) =>
                  update({
                    time: e.target.value,
                    approximate: !!e.target.value,
                  })
                }
              >
                <option value="">或选择传统时辰</option>
                {[..."子丑寅卯辰巳午未申酉戌亥子"].map((x, i) => (
                  <option
                    key={i}
                    value={String(Math.min(i * 2, 23)).padStart(2, "0") + ":00"}
                  >
                    {i === 0 ? "早" : i === 12 ? "晚" : ""}
                    {x}时 · {Math.max(i * 2 - 1, 0)}:00 – {Math.min(i * 2, 23)}
                    :59
                  </option>
                ))}
              </select>
              {f.approximate && (
                <p>只知道大概时间也可以，我们会略过无法确认的部分。</p>
              )}
              <button onClick={() => update({ time: "", approximate: false })}>
                不知道出生时间
              </button>
              <p>不知道也没关系，生肖分析照常可用。</p>
              <label>
                <input
                  type="checkbox"
                  checked={f.late}
                  onChange={(e) => update({ late: e.target.checked })}
                />
                从晚上 11 点开始算新的一天（默认午夜）
              </label>
            </div>,
            <div key="zone">
              <select
                value={f.tz}
                onChange={(e) => update({ tz: e.target.value })}
              >
                {Array.from(
                  new Set([
                    f.tz,
                    "Asia/Kuala_Lumpur",
                    "Asia/Singapore",
                    "Asia/Shanghai",
                    "Asia/Taipei",
                    "Asia/Hong_Kong",
                    ...Intl.supportedValuesOf("timeZone"),
                  ]),
                ).map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <p>
                选择出生地对应的 IANA
                时区。采用当地民用时间，按历史规则计算夏令时及偏移。此时区也用于每日更新。
              </p>
            </div>,
            <div key="sex">
              {select(["男", "女", "跳过"], f.sex || "跳过", (x) =>
                update({ sex: x === "男" || x === "女" ? x : "" }),
              )}
              <p>仅用于补充个人解读。跳过也能查看每日提醒。</p>
            </div>,
            select([...areas, "家庭", "个人成长"], f.topic, (topic) =>
              update({ topic }),
            ),
            <div key="final">
              <p>
                {f.nick || "旅人"} · {f.topic || "个人成长"}
                <br />
                {f.birth
                  ? (f.lunar ? "农历 " : "公历 ") +
                    f.birth +
                    " " +
                    (f.approximate
                      ? "时辰范围（代表时刻）" + f.time
                      : f.time || "时辰未知")
                  : "仅选择生肖"}{" "}
                · {f.tz}
              </p>
              {!f.birth &&
                select([...signs], signs[f.sign], (x) =>
                  update({ sign: signs.indexOf(x) }),
                )}
              <p>
                Demo 资料保存在服务器，浏览器会话丢失后无法恢复。日记不会提供给
                AI。
              </p>
            </div>,
          ][step]
        }
        <button
          className="primary"
          onClick={async () => {
            if (step < 7) next(step + 1);
            else if (await call("profile", f)) show("揭晓");
          }}
        >
          {step === 7 ? "揭晓我的守护者" : "继续"} <ArrowRight />
        </button>
        <div className="row">
          {step > 0 && <button onClick={() => next(step - 1)}>上一步</button>}
          {go("选择生肖", "跳过，直接选择生肖")}
        </div>
      </>
    );
  }
  if (panel === "揭晓")
    return (
      <div className="text-center">
        <motion.div
          initial={{ scale: 0.4, rotate: -18 }}
          animate={{ scale: 1, rotate: 0 }}
        >
          {feature(sign)}
        </motion.div>
        <h2>
          {signs[sign]} · {names[sign]}
        </h2>
        <p>你的命运旅程，正式开始。</p>
        <button className="primary" onClick={() => show("我的旅程")}>
          进入我的旅程
        </button>
      </div>
    );
  const days = Object.keys(s.awards)
    .filter((x) => x.endsWith("签到"))
    .sort()
    .reverse();
  const streak = days.reduce(
    (n, x, i) =>
      i === n &&
      Date.parse(days[0].slice(0, 10)) - Date.parse(x.slice(0, 10)) ===
        i * 86400000 &&
      Date.parse(d.date) - Date.parse(days[0].slice(0, 10)) <= 86400000
        ? n + 1
        : n,
    0,
  );
  if (panel === "我的旅程" && !s.joined)
    return (
      <>
        <h2>我的主页</h2>
        <p>选好生肖后，点一下「设为我的生肖」，下次就能从这里直接看。</p>
        <div className="row">
          {go("选择生肖", "选择生肖")}
          {go("查生肖")}
          {go("开启旅程", "填写个人资料")}
        </div>
        <div className="row">
          {go("人生记录", "心情日记")}
          {go("命运博物馆", "我的收藏")}
          {auth && !data.account && go("登录")}
        </div>
        {data.account && (
          <button
            onClick={async () => {
              await auth?.signOut();
              location.reload();
            }}
          >
            退出账户
          </button>
        )}
        <details>
          <summary>更多体验</summary>
          <div className="row">
            {tools.map((k) => (
              <button key={k} onClick={() => show(k)}>
                {labels[k] || k}
              </button>
            ))}
          </div>
        </details>
      </>
    );
  if (panel === "我的旅程")
    return (
      <>
        <h2>{p.nick || "旅人"}，你好</h2>
        <p>
          {d.date}　农历{d.lunar} · {d.gz}日 · {d.jie}
        </p>
        <div className="idle">{feature(sign)}</div>
        <h3>
          {signs[sign]} · {names[sign]}　Lv.{String(lv).padStart(2, "0")}{" "}
          {level}
        </h3>
        <small>
          {total} XP　·　累计签到 {days.length} 天 · 连续 {streak} 天
        </small>
        <progress value={total} max={limits[lv] || total} />
        <div className="row">
          {task("签到")}
          {go("开启旅程", "编辑档案")}
          <button onClick={() => guardian(sign)}>年度运程</button>
          {data.account ? (
            <button
              onClick={async () => {
                await auth?.signOut();
                location.reload();
              }}
            >
              退出账户
            </button>
          ) : (
            auth && go("登录")
          )}
        </div>
        <div className="panel">
          <em>今日整体运势</em>
          <h2>{info.today.title}</h2>
          <p>{info.summary}</p>
          <p>{info.today.text}</p>
          <details>
            <summary>事业、财运、感情、健康</summary>
            <Outlook areas={info.areas} />
          </details>
          <div className="row">
            {task("阅读")}
            {task("行动")}
            {go("人生记录", "写日记")}
          </div>
        </div>
        <div className="row">
          {go("个人报告", "我的解读")}
          {go("分享卡")}
        </div>
        <details>
          <summary>本周主题 · {year.months[+d.date.slice(5, 7) - 1]}</summary>
          <p>从{gifts[sign]}开始，写下一项想坚持到周末的行动。</p>
          <div className="row">
            {task("周读")}
            {task("月目标")}
          </div>
        </details>
        <Reminders call={call} zone={p.tz} enabled={data.pushEnabled} />
        <details>
          <summary>成长时间线</summary>
          {Object.entries(s.awards)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([x, v]) => (
              <p key={x}>
                {x}　+{v} XP
              </p>
            ))}
          <small>等级仅代表参与度。中断签到不会扣减奖励。</small>
        </details>
        <details>
          <summary>更多体验</summary>
          <div className="row">
            {tools.map((k) => (
              <button key={k} onClick={() => show(k)}>
                {labels[k] || k}
              </button>
            ))}
          </div>
        </details>
      </>
    );
  if (panel === "个人报告")
    return (
      <>
        <h2>属{signs[sign]}的你</h2>
        <small>
          {d.date} · {c ? "结合你提供的生日" : "按生肖解读"}
        </small>
        <h3>{info.title}</h3>
        <p>{info.summary}</p>
        <h3>今天可以试试</h3>
        <p>
          {info.today.text}
          {personalTip(data)}
        </p>
        <Outlook areas={info.areas} />
        <h3>{year.year} 年的生活建议</h3>
        {[info.work, info.money, info.love, info.rest].map((x) => (
          <p key={x}>{x}</p>
        ))}
        <p>仅供娱乐与自我反思。</p>
        <div className="row">
          {go("开启旅程", "更新资料")}
          {save("报告 · " + d.date)}
          <button onClick={() => window.print()}>打印 / PDF</button>
        </div>
        {back}
      </>
    );
  return (
    <>
      <h2>{labels[panel] || panel}</h2>
      <Activities {...props} save={save} />
      {back}
    </>
  );
}
