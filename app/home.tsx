"use client";
import { auth } from "./auth";
import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Globe,
  Volume2,
  VolumeX,
  UserRound,
  Menu,
  X,
  Orbit,
  Compass,
  Layers,
  Hash,
  Sun,
  CalendarDays,
  Sparkles,
  BookOpen,
  Play,
  Star,
  ScrollText,
  Users,
  Library,
  Share2,
  Crown,
  Check,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import {
  signs,
  names,
  en,
  animals,
  gifts,
  yearData as year,
  levels,
  limits,
} from "../lib/content";
import type { View } from "../lib/state";
import Experience from "./experience";
export const systems = ["八字", "紫微斗数", "易经", "数字命理", "塔罗"];
export const tools = [
  "命理日历",
  "人生记录",
  "命运博物馆",
  "关系探索",
  "天机 AI",
  "天命十二章",
  "个人报告",
  "分享卡",
  "Premium",
];
export const icons = [
  Compass,
  Orbit,
  Layers,
  Hash,
  Sun,
  CalendarDays,
  BookOpen,
  Library,
  Users,
  Sparkles,
  Play,
  ScrollText,
  Share2,
  Crown,
];
export type Call = (op: string, v?: unknown) => Promise<View | undefined>;
export default function Home({ first }: { first: View["day"] }) {
  const [data, set] = useState<View>(),
    [panel, show] = useState(""),
    [hero, slide] = useState(7),
    [chosen, choose] = useState(7),
    [lang, L] = useState(false),
    [menu, M] = useState(false),
    [sound, S] = useState(false),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const audio = useRef<AudioContext | null>(null),
    rail = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    lock = useRef(false);
  const t = (cn: string, eng: string) => (lang ? eng : cn);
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
    void call("load");
    const refresh = () => {
      if (!document.hidden) void call("load");
    };
    document.addEventListener("visibilitychange", refresh);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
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
    M(false);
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
  const s = data?.state,
    day = data?.day || first,
    joined = s?.joined || data?.account,
    sign = s?.profile.sign ?? 7;
  const total = Object.values(s?.awards || {}).reduce((a, b) => a + b, 0),
    lv = limits.filter((n) => n <= total).length;
  const open = () => show(joined ? "我的旅程" : "开启旅程");
  const guardian = (i: number) => {
    choose(i);
    show("生肖守护者");
  };
  const nav = ["首页", "十二生肖", "五大命理", "天命十二章", "天机 AI"];
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <div className="wrap bar">
          <a href="#" className="brand">
            <img src="/icon.svg" width="44" alt="" />
            DESTINY <b>365</b>
          </a>
          <nav className={menu ? "expanded" : ""}>
            {nav.map((x, i) => (
              <button
                key={x}
                onClick={() => {
                  M(false);
                  if (i < 3)
                    document.getElementById("part" + i)?.scrollIntoView();
                  else show(x);
                }}
              >
                {t(
                  x,
                  ["Home", "Guardians", "Five Arts", "Stories", "Oracle AI"][i],
                )}
                {i === 4 && <Sparkles size={14} />}
              </button>
            ))}
          </nav>
          <div className="controls">
            <button aria-label="环境音" onClick={music}>
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button onClick={() => L(!lang)} aria-label="切换首页语言">
              <Globe size={18} />
              {t("简中", "EN")}
              <ChevronDown size={13} />
            </button>
            <button
              className="login"
              onClick={() => show(joined ? "我的旅程" : "登录")}
            >
              <UserRound size={17} />
              {joined
                ? s?.profile.nick?.slice(0, 5) || t("我的旅程", "Journey")
                : t("登录", "Sign in")}
            </button>
            <button className="hamb" aria-label="菜单" onClick={() => M(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="part0">
        <section className="hero">
          <div className="sky" />
          {hero !== 7 && (
            <motion.img
              key={hero}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="alternate"
              src={"/" + hero + ".webp"}
              alt={names[hero]}
            />
          )}
          <div className="dust">
            {Array.from({ length: 54 }, (_, i) => (
              <i
                key={i}
                style={{
                  top: ((i * 37) % 100) + "%",
                  left: ((i * 73) % 100) + "%",
                  animationDelay: -i * 0.23 + "s",
                }}
              />
            ))}
          </div>
          <div className="wrap stage">
            <div className="intro">
              <div className="eyebrow">
                <span />
                ✦　{t("命 运 365", "DESTINY 365")}　✦
                <span />
              </div>
              <h1>
                DESTINY <b>365</b>
              </h1>
              <h2>
                {t(
                  "每一天，遇见不同的自己。",
                  "Every Day, Discover a Different You.",
                )}
              </h2>
              <p>
                {t("融合东方五大命理视角，", "Five traditions, one journey.")}
                <br />
                {t(
                  "开启一段属于你的365天人生旅程。",
                  "Discover your story, one day at a time.",
                )}
              </p>
              <div className="cta">
                <button className="primary" onClick={open}>
                  <Sparkles size={19} />
                  {joined
                    ? t("进入我的旅程", "My journey")
                    : t("开启我的命运旅程", "Start my journey")}
                  <ArrowRight size={19} />
                </button>
                <button className="outline" onClick={() => show("选择生肖")}>
                  <Compass size={20} />
                  {t("探索" + year.year + "十二生肖", "Explore " + year.year)}
                </button>
              </div>
              <button className="guest" onClick={() => show("选择生肖")}>
                {t("以游客身份体验", "Explore as guest")}{" "}
                <ArrowRight size={15} />
              </button>
            </div>
            <div className="switcher">
              <button
                aria-label="上一位"
                onClick={() => slide((hero + 11) % 12)}
              >
                <ChevronLeft />
              </button>
              <div>
                <strong>
                  {signs[hero]} · {names[hero]}
                </strong>
                <small>THE {en[hero].toUpperCase()}</small>
              </div>
              <button
                aria-label="下一位"
                onClick={() => slide((hero + 1) % 12)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </section>
        <div className="wrap">
          <section className="daily">
            <div className="sun">
              <Sun strokeWidth={1} size={44} />
            </div>
            <div>
              <em>{t("今日天命主题", "DAILY THEME")}</em>
              <h3>{t(day.theme, "A moment to reflect")}</h3>
            </div>
            <div className="date">
              <span>
                {day.date.replaceAll("-", " . ")}　{t("星期" + day.week, "")}
              </span>
              <p>
                农历{day.lunar}　·　{day.gz}日　·　{day.jie}
              </p>
            </div>
            <button onClick={() => show("我的旅程")}>
              {t("查看今日指引", "Daily guide")} <ArrowRight size={18} />
            </button>
          </section>
          <section id="part1" className="block">
            <div className="sectionhead">
              <div>
                <em>✦　ZODIAC GUARDIANS</em>
                <h2>{t("十二生肖守护者", "Meet the guardians")}</h2>
              </div>
              <div className="arrows">
                {[-1, 1].map((n) => (
                  <button
                    key={n}
                    aria-label={n < 0 ? "向左" : "向右"}
                    onClick={() =>
                      rail.current?.scrollBy({
                        left: n * rail.current.clientWidth * 0.99,
                        behavior: "smooth",
                      })
                    }
                  >
                    {n === 1 ? <ChevronRight /> : <ChevronLeft />}
                  </button>
                ))}
              </div>
            </div>
            <div className="rail" ref={rail}>
              {names.map((name, i) => (
                <button
                  className="portrait"
                  key={name}
                  onClick={() => guardian(i)}
                >
                  <img alt={animals[i]} src={"/" + i + ".webp"} />
                  <span>
                    {t(signs[i] + " · " + name, animals[i])}
                    <small>THE {en[i].toUpperCase()}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section id="part2" className="block">
            <em>✦　THE FIVE ARTS</em>
            <h2>{t("五大命理体系", "Five perspectives")}</h2>
            <div className="arts">
              {systems.map((x, i) => {
                const Icon = icons[i];
                return (
                  <button key={x} onClick={() => show(x)}>
                    <Icon strokeWidth={1} />
                    <strong>
                      {t(
                        x,
                        ["BaZi", "Zi Wei", "I Ching", "Numbers", "Tarot"][i],
                      )}
                    </strong>
                    <small>
                      {
                        [
                          "四柱与五行",
                          "十二宫星曜",
                          "六十四卦",
                          "个人周期",
                          "每日一牌",
                        ][i]
                      }
                    </small>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="journey">
            <em>365 DAYS OF DISCOVERY</em>
            <h2>{t("365 天，记录你的成长", "Your daily journey")}</h2>
            <p>每日行动、反思与收藏，陪伴守护者从天命初启成长为命运创造者。</p>
            <button className="primary" onClick={open}>
              免费个人命理体验 <ArrowRight />
            </button>
          </section>
          <div className="links">
            {tools.map((x, i) => {
              const Icon = icons[i + 5];
              return (
                <button key={x} onClick={() => show(x)}>
                  <Icon />
                  {x}
                  <ChevronRight />
                </button>
              );
            })}
          </div>
          <section className="block">
            <em>FAQ</em>
            <h2>常见问题</h2>
            {[
              "需要注册吗？",
              "不知道出生时间怎么办？",
              "这些结果可以预测未来吗？",
              "Premium 如何计费？",
            ].map((x, i) => (
              <details key={x}>
                <summary>{x}</summary>
                <p>
                  {
                    [
                      "游客可使用所有免费内容。Demo 资料保存在服务端，通过当前浏览器的会话访问。",
                      "可以跳过时辰，系统会隐藏无法确认的柱位和完整紫微命盘。",
                      "传统文化象征仅供娱乐和自我反思，请依据现实资料作决定。",
                      "当前仅提供沙盒体验，不会发生真实扣费。",
                    ][i]
                  }
                </p>
              </details>
            ))}
          </section>
          <footer>
            DESTINY 365　·　命运365　｜　{data?.ai ? "AI 已配置" : "本地 DEMO"}
            　｜　仅供文化体验与自我反思
          </footer>
        </div>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === dialog.current) show("");
        }}
      >
        <article>
          <div className="modalhead">
            <em>✦　DESTINY 365　/　DEMO</em>
            <button aria-label="关闭" onClick={() => show("")}>
              <X />
            </button>
          </div>
          {panel && data ? (
            <Experience
              key={panel}
              {...{
                panel,
                show,
                data,
                call,
                chosen,
                guardian,
                total,
                lv,
                sign,
              }}
              level={levels[lv - 1]}
            />
          ) : (
            !error && "星盘加载中…"
          )}
          {error && <p role="alert">{error}</p>}
          {busy && <progress />}
        </article>
      </dialog>
    </MotionConfig>
  );
}
