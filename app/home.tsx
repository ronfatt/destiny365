"use client";
import { auth } from "./auth";
import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  VolumeX,
  UserRound,
  X,
  CalendarDays,
  BookOpen,
  Bookmark,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Sun,
  Search,
  ArrowRight,
  Compass,
  Check,
} from "lucide-react";
import { MotionConfig } from "motion/react";
import { signs, names, animals, levels, limits } from "../lib/content";
import Outlook from "./outlook";
import { labels } from "../lib/outlook";
import { reading, type Day } from "../lib/reading";
import type { View } from "../lib/state";
import { isHost } from "../lib/duo";
import Master from "./master";
import Experience from "./experience";
export type Call = (op: string, v?: unknown) => Promise<View | undefined>;
export default function Home({
  first,
  initial,
}: {
  first: Day[];
  initial: number;
}) {
  const [large, setLarge] = useState(false);
  useEffect(() => {
    try {
      setLarge(localStorage.getItem("destiny-large-text") === "on");
    } catch {}
  }, []);
  const readingControl = (
    <button
      className="readingControl"
      aria-label="大字模式"
      aria-pressed={large}
      onClick={() => {
        setLarge(!large);
        try {
          localStorage.setItem("destiny-large-text", large ? "off" : "on");
        } catch {}
      }}
    >
      {large ? "标准字" : "大字"}
    </button>
  );
  const [quick, Quick] = useState<false | number>(false);
  const [speaker, speakerName] = useState("");
  const [data, set] = useState<View>(),
    [panel, show] = useState(""),
    [entry, select] = useState(initial),
    [sound, S] = useState(false),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const current = quick === false ? entry : quick;
  const master = isHost(entry);
  const audio = useRef<AudioContext | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    lock = useRef(false);

  const call: Call = async (op, v) => {
    if (lock.current) return;
    lock.current = true;
    B(true);
    E("");
    try {
      const token = auth
        ? (await auth.getSession()).data.session?.access_token
        : null;
      const res = await fetch("/api", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
          },
          body: JSON.stringify({ op, v }),
        }),
        json = await res.json();
      if (!res.ok) throw Error(json.error);
      set(json);
      return json;
    } catch (e) {
      E(e instanceof Error ? e.message : "连接失败");
    } finally {
      B(false);
      lock.current = false;
    }
  };
  useEffect(() => {
    const pop = () => {
      Quick(false);
      show("");
      select(
        animals.findIndex(
          (x) =>
            x.toLowerCase() ===
            new URLSearchParams(location.search).get("sign"),
        ),
      );
    };
    window.addEventListener("popstate", pop);
    void call("load");
    const refresh = () => {
      if (!document.hidden && !dialog.current?.open) void call("load");
    };
    document.addEventListener("visibilitychange", refresh);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("popstate", pop);
      audio.current?.close();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
    document.body.style.overflow = panel ? "hidden" : "";
    E("");
  }, [panel]);
  function music() {
    if (audio.current) {
      audio.current.close();
      audio.current = null;
      S(false);
      return;
    }
    const ac = new AudioContext();
    audio.current = ac;
    S(true);
    [146.83, 220, 293.66, 369.99, 440].forEach((freq, i) => {
      const osc = ac.createOscillator(),
        vol = ac.createGain(),
        wave = ac.createOscillator(),
        gain = ac.createGain();
      osc.frequency.value = freq;
      vol.gain.value = 0.018;
      gain.gain.value = 0.017;
      wave.frequency.value = 0.05 + i * 0.028;
      wave.connect(gain).connect(vol.gain);
      wave.start();
      osc.connect(vol).connect(ac.destination);
      osc.start();
    });
  }
  const state = data?.state,
    day = data?.day || first[0],
    sign = state?.profile.sign ?? 7;
  const total = Object.values(state?.awards || {}).reduce((a, b) => a + b, 0),
    lv = limits.filter((n) => n <= total).length;
  const [y, m, d] = day.date.split("-").map(Number);
  const dateLabel = (
    <div className="dateLabel">
      <CalendarDays />
      {y}年{m}月{d}日　星期{day.week}
      <span />
      农历{day.lunar}
    </div>
  );
  function guardian(i: number) {
    Quick(false);
    show("");
    if (entry !== i) {
      history.pushState(
        {},
        "",
        i < 0 ? "/" : "/?sign=" + animals[i].toLowerCase(),
      );
      select(i);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const r =
    current < 0
      ? null
      : reading(current, data?.days?.[current] || first[current]);
  const plan = state?.plans?.[day.date];
  const favorite = "守护者 · " + names[current];
  const saved = !!state?.saved[favorite];
  const mine = state?.joined && sign === current;
  const nav = [
    ["生肖运势", ""],
    ["运势日历", "命理日历"],
    ["心情日记", "人生记录"],
    ["我的收藏", "命运博物馆"],
  ];
  return (
    <MotionConfig reducedMotion="user">
      {master && (
        <div hidden={quick !== false}>
          <Master
            key={entry}
            initialHost={entry}
            readingControl={readingControl}
            call={call}
            data={data}
            error={error}
            busy={busy}
            back={() => guardian(-1)}
            daily={(sign, name) => {
              speakerName(name);
              Quick(sign);
              window.scrollTo(0, 0);
            }}
          />
        </div>
      )}
      <div
        data-large={large}
        className="zodiacApp"
        hidden={master && quick === false}
      >
        <header className="appbar">
          <div className="wrap bar">
            <a
              href="/"
              className="brand"
              onClick={(e) => {
                e.preventDefault();
                guardian(-1);
              }}
            >
              <img src="/icon.svg" width="44" alt="" />
              DESTINY <b>365</b>
            </a>
            <nav>
              {nav.map(([title, destination], i) => {
                const Icon = [Compass, CalendarDays, BookOpen, Bookmark][i];
                return (
                  <button
                    key={title}
                    className={panel === destination ? "active" : ""}
                    onClick={() =>
                      destination ? show(destination) : guardian(-1)
                    }
                  >
                    <Icon />
                    {title}
                  </button>
                );
              })}
            </nav>
            <div className="settings">
              <button aria-label="环境音" aria-pressed={sound} onClick={music}>
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
              {readingControl}
              <button className="profile" onClick={() => show("我的旅程")}>
                <span>
                  {state?.joined ? (
                    <img src={"/" + sign + ".webp"} alt="" />
                  ) : (
                    <UserRound />
                  )}
                </span>
                <span className="profileName">
                  {state?.profile.nick?.slice(0, 5) || "我的"}
                </span>
                <ChevronDown />
              </button>
            </div>
          </div>
        </header>
        <main>
          {!r ? (
            <>
              <section className="panorama">
                <div className="wrap welcome">
                  {dateLabel}
                  <h1>
                    每一天，<b>遇见不同的自己。</b>
                  </h1>
                  <p>事业、财运、感情、健康，今天先顾哪一件？</p>
                </div>
              </section>
              <section className="wrap chooser">
                <div className="chooseTitle">
                  <h2>
                    <i />
                    选择你的生肖
                    <i />
                  </h2>
                  <button onClick={() => show("查生肖")}>
                    <Search />
                    查生肖
                  </button>
                </div>
                <div className="zodiacs">
                  {names.map((name, i) => (
                    <button
                      className="animal"
                      key={name}
                      aria-label={"查看属" + signs[i] + "的分析"}
                      onClick={() => guardian(i)}
                    >
                      <img src={"/" + i + ".webp"} alt="" />
                      <div>
                        <strong>{signs[i]}</strong>
                        <span>
                          <i className="animalVerb">与{signs[i]}大师</i>聊聊
                        </span>
                        <ChevronRight />
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <section className="wrap analysis" key={current}>
              <div className="backbar">
                {" "}
                {master && (
                  <button
                    onClick={() => {
                      Quick(false);
                      window.scrollTo(0, 0);
                    }}
                  >
                    返回{speaker}
                  </button>
                )}
                <button onClick={() => guardian(-1)}>
                  <ChevronLeft />
                  全部生肖
                </button>
                <button
                  aria-pressed={saved}
                  disabled={!data || busy}
                  onClick={() => call("save", favorite)}
                >
                  <Bookmark fill={saved ? "currentColor" : "none"} />
                  {saved ? "已收藏" : "收藏"}
                </button>
              </div>
              <div
                className="signHero"
                style={{ backgroundImage: "url(/" + current + ".webp)" }}
              >
                <div>
                  <em>
                    属{r.sign} · {m}月{d}日 · 整体运势
                  </em>
                  <h1>{r.title}</h1>
                  <p>{r.summary}</p>
                  <small>
                    {r.generated ? "AI 今日解读" : "编辑版"}
                    {!r.generated && data?.ai ? " · AI 解读暂未发布" : ""}
                  </small>
                </div>
              </div>
              <div className="dailyNote">
                <Sun />
                <div>
                  <small>今天先做这件事</small>
                  <p>{r.today.text}</p>
                </div>
              </div>
              {plan && (
                <div className="myPlan" role="status">
                  <strong>
                    {plan.done ? "已完成" : "我的今日行动"} · 属
                    {signs[plan.sign]} · {labels[plan.topic]}
                  </strong>
                  <p>{plan.action}</p>
                  <div className="row">
                    {!plan.done && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          call("plan", {
                            ...plan,
                            date: day.date,
                            mode: "done",
                          })
                        }
                      >
                        <Check />
                        我做到了
                      </button>
                    )}
                    <button onClick={() => show("人生记录")}>看近七天</button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        call("plan", { ...plan, date: day.date, mode: "clear" })
                      }
                    >
                      取消选择
                    </button>
                  </div>
                </div>
              )}
              <h2>{plan ? "今天的四个重点" : "今天，你想试哪一件？"}</h2>
              <Outlook
                areas={r.areas}
                selected={plan?.sign === current ? plan.topic : undefined}
                busy={!data || busy}
                pick={
                  plan
                    ? undefined
                    : (topic) =>
                        call("plan", {
                          date: day.date,
                          sign: current,
                          topic,
                          action: r.areas[topic].action,
                          mode: "choose",
                        }).then((result) => {
                          if (result)
                            requestAnimationFrame(() =>
                              document
                                .querySelector(".myPlan")
                                ?.scrollIntoView({ block: "center" }),
                            );
                        })
                }
              />
              <details className="annual">
                <summary>
                  {r.year} 年 · 属{r.sign}的年度建议
                </summary>
                <h2>{r.annualTitle}</h2>
                <p>{r.annualSummary}</p>
                {[r.work, r.money, r.love, r.rest].map((x, i) => (
                  <p key={i}>{x}</p>
                ))}
              </details>
              <div className="endActions">
                {!data?.chart && !mine && (
                  <button
                    className="primary"
                    disabled={!data || busy}
                    onClick={() =>
                      call("profile", { ...state!.profile, sign: current })
                    }
                  >
                    设为我的生肖
                  </button>
                )}
                {mine && (
                  <button onClick={() => show("分享卡")}>
                    <Check />
                    我的生肖 · 制作分享卡
                  </button>
                )}
                <button onClick={() => show("人生记录")}>
                  写下今天的想法
                  <BookOpen />
                </button>
                <button onClick={() => guardian(-1)}>
                  换个生肖
                  <ArrowRight />
                </button>
              </div>
            </section>
          )}
        </main>
        {error && !panel && (
          <p role="alert" className="wrap">
            {error}
          </p>
        )}
        <footer className="wrap">
          命运365　·　Demo　｜　生肖解读仅供娱乐和自我反思
        </footer>
      </div>
      <dialog
        ref={dialog}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === dialog.current) show("");
        }}
      >
        <article>
          <div className="modalhead">
            <em>✦　DESTINY 365</em>
            <button aria-label="关闭" onClick={() => show("")}>
              <X />
            </button>
          </div>
          {panel && data ? (
            <Experience
              key={panel}
              {...{
                calendarSign:
                  current >= 0 ? current : state?.joined ? sign : -1,
                panel,
                show,
                data,
                call,

                guardian,
                total,
                lv,
                sign,
              }}
              level={levels[lv - 1]}
            />
          ) : (
            !error && "加载中…"
          )}
          {error && <p role="alert">{error}</p>}
          {busy && <progress />}
        </article>
      </dialog>
    </MotionConfig>
  );
}
