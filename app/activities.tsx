import Outlook from "./outlook";
import { labels } from "../lib/outlook";
import { reading } from "../lib/reading";
import Art from "./card";
import { guaAdvice, tarotName, areas } from "../lib/content";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  cards,
  spreads,
  hex,
  figures,
  gua,
  signs,
  relation,
  gifts,
  names,
  yearData as year,
} from "../lib/content";
import type { View } from "../lib/state";
import type { Call } from "./home";
import zhou from "../lib/zhou.json";
export default function Activities({
  calendarSign,
  panel,
  data,
  call,
  save,
  show,
  sign,
  guardian,
  level,
}: {
  calendarSign: number;
  panel: string;
  data: View;
  call: Call;
  save: (k: string) => React.ReactNode;
  show: (x: string) => void;
  sign: number;
  guardian: (i: number) => void;
  level: string;
}) {
  const { state: s, day: d } = data,
    date = d.date;
  const [zodiac, changeZodiac] = useState(calendarSign),
    [n, N] = useState(0),
    [q, Q] = useState(""),
    [checked, C] = useState(false),
    [fields, F] = useState(s.journal[date] || ["", "", "", "", "", ""]),
    [start, A] = useState(date.slice(0, 7) + "-01"),
    [selected, D] = useState(date),
    [msg, M] = useState("");
  useEffect(() => {
    if (panel === "命理日历" && zodiac >= 0)
      void call("calendar", { start, sign: zodiac });
  }, [start, zodiac]);
  function download(url: string, name: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  }
  const exp = (content: unknown) =>
    download(
      "data:application/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(content, null, 2)),
      panel + ".json",
    );
  const share = async (title: string) => {
    try {
      if (navigator.share)
        await navigator.share({ title, text: title, url: location.origin });
      else {
        await navigator.clipboard.writeText(title + " " + location.origin);
        M("已复制分享链接");
      }
    } catch {
      M("未分享");
    }
  };
  const options = (items: string[], value = n, change = N) => (
    <select value={value} onChange={(e) => change(+e.target.value)}>
      {items.map((x, i) => (
        <option value={i} key={i}>
          {x}
        </option>
      ))}
    </select>
  );
  if (panel === "塔罗") {
    const draw = s.draws[date + "-" + n];
    return (
      <>
        <p>Rider–Waite–Smith · {date} · 每种牌阵当日锁定一次</p>
        {options(spreads.map((x, i) => x + (i ? " · Premium" : "")))}
        <input
          value={q}
          onChange={(e) => Q(e.target.value)}
          placeholder="想反思的问题（可选，仅本次显示）"
        />
        {!draw ? (
          <>
            <p>静心片刻，选择一张牌背。</p>
            <div className="gridbox">
              {[0, 1, 2].map((i) => (
                <motion.button
                  key={i + "-" + n}
                  initial={{ x: (1 - i) * 70, rotate: 10 }}
                  animate={{ x: 0, rotate: 0 }}
                  aria-label={"选牌" + (i + 1)}
                  className="tarot"
                  onClick={() => call("draw", n)}
                >
                  <img src="/icon.svg" alt="" />
                </motion.button>
              ))}
            </div>
            {n > 0 && s.expires <= date && (
              <div className="row">
                <button onClick={() => show("Premium")}>开启沙盒会员</button>
              </div>
            )}
          </>
        ) : (
          draw.map(({ id, rev }, i) => (
            <motion.div
              key={id}
              initial={{ rotateY: 90 }}
              animate={{ rotateY: 0 }}
              className="panel"
            >
              <em>
                {n === 1
                  ? ["过去", "现在", "未来"][i]
                  : n
                    ? ["现状", "挑战", "行动"][i]
                    : "每日一张"}
                　·　{cards[id].suit}
              </em>
              <Art id={id} rev={rev} />
              <small>{tarotName(id)}</small>
              <h2>
                ✧　{cards[id].name} · {rev ? "逆位" : "正位"}
              </h2>
              <p>
                {rev ? cards[id].reversed : cards[id].upright}。围绕「
                {q || "今日主题"}」，你愿意尝试什么改变？
              </p>
              <details>
                <summary>延伸反思</summary>
                {[
                  "工作中有什么可以小范围验证？",
                  "如何复查一笔支出的必要性？",
                  "对方的想法有哪些需要亲自确认？",
                  "你希望改变哪一个习惯？",
                ].map((x, i) => (
                  <p key={i}>
                    {[...areas.slice(0, 3), "成长"][i]} · 从「{cards[id].key}
                    」出发，{x}
                  </p>
                ))}
              </details>
              {save("塔罗 · " + cards[id].name)}
            </motion.div>
          ))
        )}
        <details>
          <summary>78 张牌图鉴</summary>
          {cards.map((x) => (
            <p key={x.id}>
              {x.name}　·　{x.key}
            </p>
          ))}
        </details>
      </>
    );
  }
  if (panel === "易经") {
    const l = s.lines,
      done = l.length === 6,
      i = q ? +q : done ? gua(l) : d.hex,
      g = figures[i];
    return (
      <>
        <p>
          互动起卦 · 每次投三枚铜钱，正面为 3，背面为 2。自下而上，6 老阴、7
          少阳、8 少阴、9 老阳。老阴老阳变爻。
        </p>
        <div className="text-center">
          {l
            .map((x, j) => (
              <div key={j}>
                <b>{x % 2 ? "━━━━━━" : "━━　━━"}</b>　{x}{" "}
                {x === 9 || x === 6 ? "变" : ""}
              </div>
            ))
            .reverse()}
        </div>
        <button
          className="primary"
          onClick={() => {
            Q("");
            call("cast");
          }}
        >
          {done ? "重新起卦" : "投掷铜钱 · 第 " + (l.length + 1) + " 爻"}
        </button>
        {done && (
          <p>
            互动本卦 · {hex[gua(l)]} → 变卦 · {hex[gua(l, true)]}
          </p>
        )}
        <h3>{q ? "卦象浏览" : done ? "本卦" : "每日象征卦 · 编辑规则"}</h3>
        {options(
          hex.map((x, i) => i + 1 + " · " + x),
          i,
          (x) => Q(String(x)),
        )}
        <h2>
          {String.fromCodePoint(0x4dc0 + i)}　{g.name}　上{g.upper}下{g.lower}
        </h2>
        <p>{zhou[i][0]}</p>
        <p>现代行动参考 · {guaAdvice[i]}。</p>
        <details>
          <summary>《周易》彖辞、象辞与六爻</summary>
          <p>彖曰 · {zhou[i][7]}</p>
          <p>象曰 · {zhou[i][8]}</p>
          {zhou[i].slice(1, 7).map((x, k) => (
            <p key={k}>{x}</p>
          ))}
          <a
            href="https://zh.wikisource.org/wiki/周易"
            target="_blank"
            rel="noreferrer"
          >
            古文来源 · 维基文库
          </a>
        </details>
        {save("易经 · " + g.name)}
        <details>
          <summary>历史起卦 · {s.readings.length}</summary>
          {s.readings.map((r, j) => (
            <p key={j}>
              {r.join(" / ")}　{hex[gua(r)]} → {hex[gua(r, true)]}
            </p>
          ))}
        </details>
      </>
    );
  }
  if (panel === "天机 AI")
    return (
      <>
        <em>ORACLE AI　·　{data.ai ? "OpenAI" : "本地反思练习，未连接 AI"}</em>
        <p>
          今日已用 {s.usage[date] || 0} / {s.expires > date ? 30 : 5} 次
        </p>
        {s.messages.map(([a, b], i) => (
          <div key={i} className="panel">
            <strong>{a}</strong>
            <p>{b}</p>
          </div>
        ))}
        <label>
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => C(e.target.checked)}
          />
          这次回答可以参考我的生肖、生日解读和抽牌记录
        </label>
        <small>不读取日记。已连接时，问题及授权资料将发送至 OpenAI。</small>
        <textarea
          maxLength={400}
          placeholder="有什么想一起梳理的事？"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <button
          className="primary"
          disabled={!q.trim()}
          onClick={async () => {
            if (await call("chat", { q, consent: checked })) Q("");
          }}
        >
          发送
        </button>
        <div className="row">
          <button onClick={() => exp(s.messages)}>导出</button>
          <button
            onClick={() => {
              if (confirm("删除全部对话？")) call("clear");
            }}
          >
            删除对话
          </button>
        </div>
      </>
    );
  if (panel === "人生记录") {
    const plans = Object.entries(s.plans || {})
      .filter(
        ([k]) => k <= date && Date.parse(date) - Date.parse(k) < 7 * 86400000,
      )
      .sort(([a], [b]) => b.localeCompare(a));
    const moods = ["低落", "疲倦", "平静", "愉快", "充实"],
      entries = Object.entries(s.journal).sort(([a], [b]) =>
        b.localeCompare(a),
      );
    return (
      <>
        <p>{date} · 仅本会话可见，不向 AI 提供</p>
        {plans.length > 0 && (
          <div className="panel">
            <h3>
              近七天 · 完成了 {plans.filter(([, p]) => p.done).length} 件事
            </h3>
            {plans.map(([k, p]) => (
              <p key={k}>
                <strong>
                  {k.slice(5)} · {labels[p.topic]} ·{" "}
                  {p.done ? "已完成" : "未打卡"}
                </strong>
                <br />
                {p.action}
              </p>
            ))}
          </div>
        )}
        {!s.disabled && (
          <>
            <div className="row">
              {moods.map((x) => (
                <button
                  key={x}
                  className={fields[0] === x ? "selected" : ""}
                  onClick={() => F([x, ...fields.slice(1)])}
                >
                  {x}
                </button>
              ))}
            </div>
            {[
              "今日目标",
              "完成事项",
              "遇到的问题",
              "值得感恩的事情",
              "明天希望改善的事情",
            ].map((x, i) => (
              <input
                key={x}
                value={fields[i + 1]}
                placeholder={x}
                onChange={(e) => {
                  F(fields.map((a, j) => (i + 1 === j ? e.target.value : a)));
                  M("");
                }}
              />
            ))}
            <button
              className="primary"
              onClick={async () => {
                if (await call("journal", fields)) M("今日记录已保存");
              }}
            >
              保存今日记录
            </button>
            <p>{msg}</p>
          </>
        )}
        <div className="row">
          <button onClick={() => exp(s.journal)}>导出日记</button>
          <button onClick={() => call("disable")}>
            {s.disabled ? "开启" : "关闭"}日记功能
          </button>
        </div>
        {!s.disabled && (
          <>
            <h3>最近七次心情记录</h3>
            {entries.some((x) => x[1][0]) ? (
              <ResponsiveContainer width="100%" height={165}>
                <LineChart
                  data={entries
                    .filter((x) => x[1][0])
                    .slice(0, 7)
                    .reverse()
                    .map(([date, f]) => ({
                      date: date.slice(5),
                      心情: moods.indexOf(f[0]),
                    }))}
                >
                  <XAxis dataKey="date" />
                  <YAxis domain={[0, 4]} tickFormatter={(v) => moods[v]} />
                  <Tooltip formatter={(v) => moods[Number(v)]} />
                  <Line dataKey="心情" stroke="#e7c78b" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p>还没有心情记录。</p>
            )}
            <p>
              本月已记录{" "}
              {entries.filter(([k]) => k.startsWith(date.slice(0, 7))).length}{" "}
              天　·　本年{" "}
              {entries.filter(([k]) => k.startsWith(date.slice(0, 4))).length}{" "}
              天
            </p>
            {entries.map(([k, v]) => (
              <details key={k}>
                <summary>
                  {k}　{v[0]}
                </summary>
                <p>{v.slice(1).join("\n")}</p>
                <button
                  onClick={async () => {
                    if (
                      confirm("删除当天记录？") &&
                      (await call("delete", k)) &&
                      k === date
                    )
                      F(Array(6).fill(""));
                  }}
                >
                  删除记录
                </button>
              </details>
            ))}
          </>
        )}
      </>
    );
  }
  if (panel === "命理日历") {
    if (zodiac < 0)
      return (
        <>
          <p>想看哪个生肖的日历？</p>
          <div className="choices">
            {[...signs].map((x, i) => (
              <button key={i} onClick={() => changeZodiac(i)}>
                <img alt="" src={"/" + i + ".webp"} />
                {x}
              </button>
            ))}
          </div>
        </>
      );
    const month =
        data.calendarSign === zodiac && data.calendar?.[0].date === start
          ? data.calendar
          : [],
      day = month.find((x) => x.date === selected);
    function move(n: number) {
      const a = new Date(start);
      a.setUTCMonth(a.getUTCMonth() + n);
      if (a.getUTCFullYear() < 1901 || a.getUTCFullYear() > 2100) return;
      A(a.toISOString().slice(0, 10));
      D(a.toISOString().slice(0, 10));
    }
    return (
      <>
        <label>
          查看生肖
          <select
            value={zodiac}
            disabled={!month.length}
            onChange={(e) => changeZodiac(+e.target.value)}
          >
            {[...signs].map((x, i) => (
              <option key={i} value={i}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <div className="row">
          <button disabled={!month.length} onClick={() => move(-1)}>
            上月
          </button>
          <strong className="text-center">{start.slice(0, 7)}</strong>
          <button disabled={!month.length} onClick={() => move(1)}>
            下月
          </button>
          <button
            disabled={!month.length}
            onClick={() => {
              A(date.slice(0, 7) + "-01");
              D(date);
            }}
          >
            今天
          </button>
        </div>
        <div className="calendar">
          {[..."一二三四五六日"].map((x) => (
            <span key={x}>{x}</span>
          ))}
          {month.map((x, i) => (
            <button
              key={x.date}
              className={x.date === selected ? "selected" : ""}
              style={{
                gridColumnStart: i
                  ? undefined
                  : "一二三四五六日".indexOf(x.week) + 1,
              }}
              onClick={() => D(x.date)}
            >
              {i + 1}
              <small>{x.term || x.lunar.split("月").pop()}</small>
            </button>
          ))}
        </div>
        {day && (
          <div className="panel">
            {day.date}　农历{day.lunar} · {day.gz}日 · {day.jie}
            <h3>
              {day.date > date
                ? "这天的提醒还没发布"
                : reading(zodiac, day).today.title}
            </h3>
            {day.date <= date && <p>{reading(zodiac, day).summary}</p>}
            <p>{day.date <= date && reading(zodiac, day).today.text}</p>
            {day.date <= date && <Outlook areas={reading(zodiac, day).areas} />}
            {Object.keys(s.awards)
              .filter((x) => x.startsWith(day.date))
              .map((x) => x.slice(10))
              .join(" · ")}
          </div>
        )}
      </>
    );
  }
  if (panel === "命运博物馆") {
    const items = Object.entries(s.saved);
    return (
      <>
        {items.length === 0 && (
          <>
            <p>
              还没有收藏。打开喜欢的生肖分析，点右上角的「收藏」，以后就能在这里找到它。
            </p>
            <button onClick={() => show("选择生肖")}>去选生肖</button>
          </>
        )}
        {items.map(([k, v]) => (
          <div key={k} className="row">
            {k.startsWith("守护者 · ") && names.includes(k.slice(6)) ? (
              <button onClick={() => guardian(names.indexOf(k.slice(6)))}>
                <img
                  width={44}
                  src={"/" + names.indexOf(k.slice(6)) + ".webp"}
                  alt=""
                />
                {signs[names.indexOf(k.slice(6))]} · {k.slice(6)}
              </button>
            ) : (
              <span>
                {k} · {v}
              </span>
            )}
            {save(k)}
          </div>
        ))}
      </>
    );
  }
  if (panel === "关系探索")
    return (
      <>
        <p>选择两位生肖，探索沟通方式。使用他人资料前请先取得授权。</p>
        <div className="fields">
          {options([...signs], q ? +q : sign, (x) => Q(String(x)))}
          {options([...signs])}
        </div>
        <select onChange={(e) => M(e.target.value)}>
          {["伴侣", "朋友", "家庭", "商业伙伴", "同事"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <h3>
          属{signs[q ? +q : sign]}和属{signs[n]}的相处建议
        </h3>
        <p>
          和{msg || "伴侣"}
          聊聊怎么兼顾「{gifts[q ? +q : sign]}」与「{gifts[n]}
          」。各自写下一条最重要的期待，再协商分工。
        </p>
      </>
    );
  if (panel === "天命十二章") {
    const date = new Date(Date.UTC(year.year, 0, 1 + n * 7)),
      m = date.getUTCMonth(),
      i = n % 12,
      episode = data.media[n + 1],
      title = episode?.title || year.chapters[m];
    return (
      <>
        <em>THE TWELVE CHAPTERS OF DESTINY</em>
        {options(
          Array.from(
            { length: 52 },
            (_, i) =>
              "第 " +
              (i + 1) +
              " 集　·　" +
              new Date(Date.UTC(year.year, 0, 1 + i * 7))
                .toISOString()
                .slice(0, 10),
          ),
        )}
        {episode ? (
          <>
            <video
              controls
              muted
              playsInline
              crossOrigin="anonymous"
              src={episode.url}
            >
              <track
                kind="subtitles"
                srcLang="zh"
                src={episode.caption || undefined}
              />
            </video>
            <p>{episode.description}</p>
          </>
        ) : (
          <>
            <img className="feature" alt={names[i]} src={"/" + i + ".webp"} />
            <h3>
              {title} · {names[i]}
            </h3>
            <p>排程预告 · 影片尚未上线</p>
            <p>
              命运之轮重新启动。{names[i]}踏入第 {m + 1} 重星域，必须学会
              {gifts[i]}，才能唤醒下一位守护者。
            </p>
          </>
        )}
        <div className="row">
          {save("短剧 · 第" + (n + 1) + "集")}
          <button onClick={() => guardian(i)}>相关生肖</button>
          <button onClick={() => share(title)}>分享</button>
          <button onClick={() => N((n + 1) % 52)}>下一集</button>
        </div>
        <p>{msg}</p>
        <button onClick={() => show("人生记录")}>
          这一集对你的人生有什么启示？
        </button>
      </>
    );
  }
  if (panel === "Premium")
    return (
      <>
        <em>SANDBOX　·　不产生真实扣费</em>
        <p>
          免费 · 每日塔罗、生肖主题、成长任务与每日 5 次对话。
          <br />
          测试会员 · 多张牌阵与每日 30 次对话。
        </p>
        {s.expires > date ? (
          <>
            <h3>有效至 {s.expires} 前</h3>
            <p>已关闭自动续订</p>
            <button onClick={() => call("refund")}>模拟退款并终止权益</button>
          </>
        ) : (
          <>
            {options(
              data.prices.map(
                (x, i) =>
                  "RM " + x.toFixed(2) + " / " + ["月", "季度", "年"][i],
              ),
            )}
            <button className="primary" onClick={() => call("buy", n)}>
              确认模拟订阅
            </button>
          </>
        )}
        <h3>沙盒账单</h3>
        {s.bills.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
      </>
    );
  if (panel === "分享卡") {
    const daily = s.draws[date + "-0"]?.[0];
    const titles = [
      d.theme,
      daily
        ? cards[daily.id].name + (daily.rev ? " · 逆位" : " · 正位")
        : "今日尚未抽牌",
      "本周 · " + gifts[sign],
      year.months[Number(date.slice(5, 7)) - 1],
      level,
      year.year + " · " + year.themes[sign],
      names[sign],
      year.chapters[0],
    ];
    const title = titles[Number(q) || 0];
    async function generate() {
      const a = document.createElement("canvas"),
        w = (a.width = 1080),
        h = (a.height = [1080, 1920, 1350][n]),
        ctx = a.getContext("2d")!,
        img = new Image();
      img.src = "/" + sign + ".webp";
      await img.decode();
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, w);
      const g = ctx.createLinearGradient(0, h * 0.3, 0, Math.min(h, w));
      g.addColorStop(0, "transparent");
      g.addColorStop(1, "#080b12");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffe6a8";
      ctx.textAlign = "center";
      [
        signs[sign] + " · " + names[sign],
        title,
        d.action,
        "DESTINY 365　 /　" + date,
        location.host,
      ].forEach((x, i) => {
        ctx.font = [46, 78, 36, 36, 25][i] + "px serif";
        ctx.fillText(x, w / 2, h - 420 + i * 90, 970);
      });
      download(a.toDataURL(), "destiny.png");
    }
    return (
      <>
        <img className="feature" src={"/" + sign + ".webp"} alt={names[sign]} />
        {options(
          [
            "今日生肖卡",
            "塔罗卡",
            "本周主题卡",
            "月度卡",
            "成长徽章",
            "年度纪念卡",
            "角色卡",
            "短剧海报",
          ],
          Number(q),
          (x) => Q(String(x)),
        )}
        <h3>{title}</h3>
        <p>
          {d.action} · {date}
        </p>
        {options(["1080 × 1080", "1080 × 1920", "1080 × 1350"])}
        <div className="row">
          <button onClick={generate}>下载图片</button>
          <button onClick={() => share(title)}>分享链接</button>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.origin);
                M("链接已复制");
              } catch {
                M(location.origin);
              }
            }}
          >
            复制链接
          </button>
        </div>
        <div className="row">
          {["Facebook", "WhatsApp", "Telegram"].map((x, i) => (
            <a
              key={x}
              target="_blank"
              rel="noopener noreferrer"
              href={
                [
                  "https://www.facebook.com/sharer/sharer.php?u=",
                  "https://wa.me/?text=" + encodeURIComponent(title + " "),
                  "https://t.me/share/url?url=",
                ][i] + encodeURIComponent(location.origin)
              }
            >
              {x}
            </a>
          ))}
        </div>
        <p>{msg}</p>
      </>
    );
  }
  return null;
}
