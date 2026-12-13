import { dailyPrompts, guaAdvice } from "../lib/content";
import Reminders from "./reminders";
import { auth, Account } from "./auth";
import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, Star } from "lucide-react";
import {
  signs,
  names,
  en,
  gifts,
  actions,
  yearData as year,
  relation,
  areas,
  advice,
  limits,
  xp,
  hex,
  cards,
  themes,
} from "../lib/content";
import type { View } from "../lib/state";
import { systems, tools, icons, type Call } from "./home";
import Activities from "./activities";
type Props = {
  panel: string;
  show: (x: string) => void;
  data: View;
  call: Call;
  chosen: number;
  guardian: (i: number) => void;
  total: number;
  lv: number;
  sign: number;
  level: string;
};
export default function Experience(props: Props) {
  const { panel, show, data, call, chosen, guardian, total, lv, sign, level } =
    props;
  const { state: s, day: d, chart: c } = data,
    p = s.profile;
  const [f, F] = useState(p),
    [step, next] = useState(0),
    [month, monthTo] = useState(0),
    [pal, P] = useState(0);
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
  const back = <div className="row">{go("我的旅程", "返回我的旅程")}</div>;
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
  const annual = (i: number) => (
    <>
      <h3>
        {year.year} {year.title} · {year.themes[i]}
      </h3>
      <p>
        年度编辑主题，仅按生肖归类。以「{gifts[i]}」为起点，试着{actions[i]}。
      </p>
      <details>
        <summary>地支关系与年度依据</summary>
        <p>
          {relation(i, 7)}
          {i === 7 ? " · 值太岁" : ""}。采用传统地支分组，两支不自动成局。
          <br />
          {year.description}
          <br />
          {year.stars}
          <br />
          {year.symbol}
        </p>
      </details>
      <details>
        <summary>五大领域与行动策略</summary>
        {areas.map((x, j) => (
          <p key={x}>
            {x} · {advice[j]}。练习{gifts[i]}时，如何兼顾
            {gifts[(i + j + 1) % 12]}？
          </p>
        ))}
      </details>
      <details>
        <summary>季度与月度主题</summary>
        <select value={month} onChange={(e) => monthTo(+e.target.value)}>
          {year.months.map((x, j) => (
            <option key={j} value={j}>
              {j + 1} 月 · {x}
            </option>
          ))}
        </select>
        <p>
          第 {Math.floor(month / 3) + 1} 季度 ·{" "}
          {["扎根", "协作", "沉淀", "转型"][Math.floor(month / 3)]}。围绕「
          {year.months[month]}」，{actions[(i + month) % 12]}。
        </p>
      </details>
    </>
  );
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
  if (panel === "生肖守护者")
    return (
      <>
        {feature(chosen)}
        <h2>
          {signs[chosen]} · {names[chosen]}
        </h2>
        <em>
          THE {en[chosen].toUpperCase()}　/　{gifts[chosen]}
        </em>
        {annual(chosen)}
        <div className="row">
          {save("守护者 · " + names[chosen])}
          {go("选择生肖", "其他生肖")}
        </div>
        <button
          className="primary"
          onClick={async () => {
            if (c || (chosen === sign && s.joined)) {
              show("我的旅程");
              return;
            }
            if (await call("profile", { ...p, sign: chosen })) show("我的旅程");
          }}
        >
          {c ? "返回个人旅程" : "以" + signs[chosen] + "的身份查看今日指引"}
        </button>
        {c && (
          <p>
            已按出生日期确定个人生肖。可在编辑档案中清空生日，切换为游客生肖。
          </p>
        )}
      </>
    );
  if (panel === "开启旅程") {
    const titles = [
      "如何称呼你？",
      "选择出生历法",
      "你的出生日期",
      "出生时刻",
      "出生地与时区",
      "传统排盘参数",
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
                <p>
                  按时辰区间排盘，不推算精确起运时刻。若区间跨越节气边界，将隐藏不确定的柱位。
                </p>
              )}
              <button onClick={() => update({ time: "", approximate: false })}>
                不知道出生时间
              </button>
              <p>未知时不生成时柱或完整紫微盘。</p>
              <label>
                <input
                  type="checkbox"
                  checked={f.late}
                  onChange={(e) => update({ late: e.target.checked })}
                />
                八字采用 23 点换日（默认 0 点）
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
              <p>仅用于传统大运顺逆及紫微排盘，跳过不影响每日体验。</p>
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
  const tarot = s.draws[d.date + "-0"]?.[0];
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
          <em>今日天命主题　/　生肖编辑指引</em>
          <h2>{d.theme}</h2>
          <p>
            {d.action}。{dailyPrompts[(Number(d.date.slice(-2)) + sign) % 12]}
          </p>
          <div className="row">
            {task("阅读")}
            {task("行动")}
            {go("人生记录", "记录心情")}
          </div>
        </div>
        <details>
          <summary>今日主题依据</summary>
          <p>
            {d.month}月 · {d.gz}日 · {d.jie} · {d.rel}
            。生肖、月支及日支索引共同对应十二项日常练习。编辑发布内容优先，个人数字和牌面独立展示。
          </p>
        </details>
        <h3>今日五维提示</h3>
        {systems.map((x, i) => (
          <details key={x}>
            <summary>
              {x}　·　
              {
                [
                  c?.pillars[2] || "日柱待确认",
                  c?.zi ? "命宫在" + c.zi.soul : "资料不足",
                  hex[d.hex] + "卦",
                  c?.numbers.个人日.value || "待补生日",
                  tarot ? cards[tarot.id].name : "尚未抽牌",
                ][i]
              }
              　·　为什么？
            </summary>
            <p>
              {
                [
                  "按出生日期与当地换日规则计算，五行数量不代表喜用神。",
                  "按出生日期、时间与传统性别参数，采用 iztro 默认流派。",
                  "以日期序号与生肖索引循环选择每日象征卦，区别于投币起卦。" +
                    guaAdvice[d.hex] +
                    "。",
                  c?.numbers.个人日.formula || "需要公历生日。",
                  "服务端安全随机抽取，每天首次结果锁定。",
                ][i]
              }{" "}
              未使用 AI 推算。
            </p>
            {go(x, "查看" + x)}
          </details>
        ))}
        <h3>今日五大领域</h3>
        {areas.map((x, i) => (
          <details key={x}>
            <summary>
              {x} · {gifts[(sign + i + Number(d.date.slice(-2))) % 12]}
            </summary>
            <p>
              {advice[i]}。这对「{d.theme}」有什么帮助？
            </p>
          </details>
        ))}
        <div className="row">
          {go("塔罗", "今日塔罗")}
          {go("天机 AI")}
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
        <h3>探索更多</h3>
        <div className="gridbox">
          {[...systems, ...tools].map((x, i) => {
            const Icon = icons[i];
            return (
              <button key={x} onClick={() => show(x)}>
                <Icon />
                {x}
              </button>
            );
          })}
        </div>
      </>
    );
  if (["八字", "紫微斗数", "数字命理", "个人报告"].includes(panel)) {
    const all = panel === "个人报告";
    return (
      <>
        <h2>{panel}</h2>
        <em>
          LEVEL {c?.zi ? 3 : c ? 2 : 1}　·　{d.date}　/　v1.0
        </em>
        {all && annual(sign)}
        {c ? (
          <>
            <p>
              公历 {c.date}　
              {p.approximate
                ? "时辰范围（代表时刻）" + p.time
                : p.time || "时辰未知"}
              　{p.tz} UTC{c.offset}
              <br />
              生肖按农历新年 · {signs[sign]}
            </p>
            {(all || panel === "八字") && (
              <>
                <h3>四柱八字</h3>
                <p>
                  立春换年 · 当地 {p.late ? "23" : "0"} 点换日 ·
                  lunar-typescript 1.8.8
                </p>
                {c.pillars.map((x, i) => (
                  <p key={i}>
                    {"年月日时"[i]}柱　<b>{x || "无法确定"}</b>　{c.details[i]}
                  </p>
                ))}
                <small>依次为五行、藏干、纳音、十神。未判断喜用神。</small>
                <p>
                  流年 {d.year} · 流月 {d.month} · 流日 {d.gz}
                </p>
                {c.yun.length > 0 && <p>大运 · {c.yun.join(" / ")}</p>}
                {!c.yun.length && (
                  <p>
                    大运仅支持已提供准确时刻与传统性别参数、出生时 UTC+8
                    的档案。
                  </p>
                )}
              </>
            )}
            {(all || panel === "紫微斗数") && (
              <>
                <h3>紫微斗数 · iztro 默认派</h3>
                {c.zi ? (
                  <>
                    <p>
                      命宫 {c.zi.soul} · 身宫 {c.zi.body}
                    </p>
                    <div className="gridbox">
                      {c.zi.palaces.map((q, i) => (
                        <button
                          key={i}
                          className={i === pal ? "selected" : ""}
                          onClick={() => P(i)}
                        >
                          {q.name} · {q.branch}
                          <small>{q.stars || "无主辅星"}</small>
                        </button>
                      ))}
                    </div>
                    <p>
                      {c.zi.palaces[pal].name} · 大限 {c.zi.palaces[pal].range}{" "}
                      岁<br />
                      三方四正 ·{" "}
                      {[0, 4, 6, 8]
                        .map((n) => c.zi!.palaces[(pal + n) % 12].name)
                        .join(" / ")}
                    </p>
                    {c.zi.flow.map((x) => (
                      <p key={x}>{x}</p>
                    ))}
                  </>
                ) : (
                  <p>需补充出生时刻及传统性别参数。</p>
                )}
              </>
            )}
            {(all || panel === "数字命理") && (
              <>
                <h3>个人数字</h3>
                <p>公历周期 · 毕达哥拉斯法，保留 11、22、33</p>
                {Object.entries(c.numbers).map(([x, v]) => (
                  <p key={x}>
                    {x}　{v.formula}
                  </p>
                ))}
              </>
            )}
          </>
        ) : (
          <p>仅有生肖资料。请输入出生日期以计算个人数字和可确认的柱位。</p>
        )}
        <p>传统文化体验，结果受流派、时区及资料精度影响，不作现实预测。</p>
        <div className="row">
          {go("开启旅程", "更新资料")}
          {save("报告 · " + panel + " " + d.date)}
          <button onClick={() => window.print()}>打印 / PDF</button>
        </div>
        {back}
      </>
    );
  }
  return (
    <>
      <h2>{panel}</h2>
      <Activities {...props} save={save} />
      {back}
    </>
  );
}
