"use client";
import BirthTalk, { begin, birthPrompt, type Interview } from "./birth-talk";
import {
  invitation,
  birthLike,
  readDate,
  blankBirth,
  type Birth,
} from "../lib/birth-talk";
import SageFace from "./sage-face";
import { useVoice } from "./use-voice";
import { feeling, farewells, corrected } from "../lib/performance";
import { useState, useRef, useEffect } from "react";
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  BriefcaseBusiness,
  Heart,
  Wallet,
  Users,
  Leaf,
  Orbit,
  MessagesSquare,
  Sun,
  Volume2,
  VolumeX,
  History,
  Bookmark,
  RotateCcw,
  Check,
  Sparkles,
  Feather,
  Trash2,
  Printer,
  X,
  AudioLines,
} from "lucide-react";
import type { View } from "../lib/state";
import type { Call } from "./home";
import {
  welcome,
  opening,
  correction,
  finish,
  year,
  type Turn,
} from "../lib/guide";
import "./master.css";
const icons = [
  BriefcaseBusiness,
  Heart,
  Wallet,
  Users,
  Leaf,
  Orbit,
  MessagesSquare,
  Feather,
];
const key = "goat-conversation-" + year;
type Memory = { turns: Turn[]; date: string; goal: string; done: boolean };
export default function Master({
  call,
  data,
  error,
  busy,
  back,
  daily,
}: {
  call: Call;
  data?: View;
  error: string;
  busy: boolean;
  back: () => void;
  daily: () => void;
}) {
  const [interview, askBirth] = useState<Interview>();
  const [birth, setSessionBirth] = useState<Birth>();
  const [turns, set] = useState<Turn[]>([]),
    [input, I] = useState(""),
    [pending, P] = useState(""),
    [note, N] = useState(""),
    [ai, A] = useState(true),
    [profileConsent, allowProfile] = useState(false),
    [cardConsent, allowCard] = useState(false),
    [castConsent, allowCast] = useState(false),
    [saved, M] = useState<Memory>(),
    [goal, G] = useState(""),
    [done, D] = useState(false),
    [ended, F] = useState(false),
    [transcript, T] = useState(false);
  const field = useRef<HTMLInputElement>(null),
    top = useRef<HTMLDivElement>(null),
    lock = useRef(false);
  const last = turns.at(-1) || welcome;
  const action = turns
    .slice(
      turns.findLastIndex(
        (t) => t.q === correction || t.source === "安全提醒",
      ) + 1,
    )
    .findLast((t) => t.action)?.action;
  const nextRequest = useRef(0);
  const intro = !turns.length && !pending && !ended;
  const closing = farewells[goal ? 1 : 0];
  const line = interview ? birthPrompt(interview) : ended ? closing : last.text;
  const mood = pending ? "thoughtful" : feeling(line, ended ? "" : last.q);
  const service = ai ? data?.voiceService || "device" : "device";
  const voice = useVoice(
    pending || transcript ? "" : line,
    mood,
    service,
    ended || interview ? undefined : last.ticket,
  );
  const speaking = voice.stage === "playing";
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const m: Memory = JSON.parse(raw);
        if (m.turns?.length) M(m);
      }
    } catch {}
  }, []);
  useEffect(() => {
    if (
      top.current &&
      top.current.getBoundingClientRect().top < 0 &&
      !field.current?.matches(":focus")
    )
      window.scrollTo({ top: 0, behavior: "instant" });
  }, [last, ended, transcript, pending, interview]);
  function append(t: Turn) {
    set((x) => [...x, t]);
  }
  function clearPersonal() {
    askBirth(undefined);
    setSessionBirth(undefined);
    allowProfile(false);
    allowCard(false);
    allowCast(false);
  }
  function skipBirth() {
    if (!interview) return;
    const topic = interview.topic;
    clearPersonal();
    I("");
    N("");
    const start = opening(topic, turns);
    if (start) append(start);
  }
  async function send(raw: string, confirmed?: Birth | null) {
    const q = raw.trim();
    if (!q || lock.current || busy || !data) return;
    I("");
    N("");

    if (confirmed === undefined) {
      if (birthLike(q) || /我的生日|生辰|个人命盘|按生日/.test(q)) {
        const parsed = readDate(q, blankBirth);
        const topic = last.q || "整体运程";
        askBirth(
          parsed
            ? {
                ...begin(topic, "time", parsed),
                echo: (parsed.lunar ? "农历 " : "公历 ") + parsed.birth,
              }
            : begin(topic, "calendar"),
        );
        return;
      }
      if (intro && Object.hasOwn(invitation, q) && !profileConsent) {
        askBirth(begin(q));
        return;
      }
    }
    if (q === correction) {
      G("");
      D(false);
      append({
        q,
        text: corrected,
        action: "",
        options: [],
        source: "",
      });
      field.current?.focus();
      return;
    }
    const scripted = confirmed === undefined ? opening(q, turns) : undefined;
    if (scripted) {
      append(scripted);
      return;
    }
    field.current?.blur();
    lock.current = true;
    P(q);
    try {
      if (ai && data.ai) {
        const wait = nextRequest.current - Date.now();
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        nextRequest.current = Date.now() + 5300;
      }
      const [r] = await Promise.all([
        call("mentor", {
          history: turns.slice(-8).map(({ q, text }) => ({ q, text })),
          q,
          consent: ai,
          profileConsent: confirmed !== undefined || profileConsent,
          birthSession:
            confirmed !== undefined ? (confirmed ?? undefined) : birth,
          cardConsent,
          castConsent,
        }),
        new Promise((resolve) => setTimeout(resolve, 950)),
      ]);
      if (r?.turn) {
        if (confirmed !== undefined) {
          allowProfile(true);
          setSessionBirth(confirmed ?? undefined);
          askBirth(undefined);
        }
        append(r.turn);
      } else if (confirmed === undefined) I(q);
    } finally {
      lock.current = false;
      P("");
    }
  }
  function save(target = goal, completed = done) {
    const record = {
      date: data?.day.date || "",
      turns,
      goal: target,
      done: completed,
    };
    try {
      localStorage.setItem(key, JSON.stringify(record));
      M(record);
      G(target);
      D(completed);
      N("已保存到这台设备，可在下次见面时继续。");
    } catch {
      N("设备不允许保存，请用对话记录打印留存。");
    }
  }
  function reset() {
    clearPersonal();
    set([]);
    I("");
    N("");
    F(false);
    G("");
    D(false);
    T(false);
  }
  function resume(m: Memory) {
    clearPersonal();
    set(m.turns);
    G(m.goal);
    D(m.done);
    N("");
    T(false);
    F(false);
    if (m.goal && m.date !== data?.day.date)
      append({
        q: "继续上次的行动",
        text:
          "上次你给自己留了一小步，" +
          m.goal +
          " 这几天试得怎么样？没来得及也没关系。",
        action: m.goal,
        source: "",
        options: ["试了，有点收获", "有点卡住了", "还没开始"],
      });
  }
  const status = pending
    ? "静心推演中"
    : speaking
      ? "正在说话"
      : input
        ? "正在聆听"
        : ended
          ? "愿你安心"
          : last.source || "在这里听你说";
  return (
    <main
      className={
        "sanctum" +
        (pending ? " thinking" : "") +
        (input ? " listening" : "") +
        (speaking ? " speaking" : "")
      }
    >
      <div className="skyArt" aria-hidden="true">
        <div className="sage">
          <SageFace mood={mood} sample={voice.sample} />
          <i className="gem" />
          <div className="wheel" />
        </div>
        {Array.from({ length: 28 }, (_, i) => (
          <i
            className="ember"
            key={i}
            style={{
              left: ((i * 47) % 99) + "%",
              top: ((i * 29) % 92) + "%",
              animationDelay: -i * 0.67 + "s",
            }}
          />
        ))}
      </div>
      <div className="sanNav">
        <button onClick={back}>
          <ChevronLeft />
          全部生肖
        </button>
        <span>
          DESTINY <b>365</b>
        </span>
        <button
          onClick={() => {
            voice.enable(false);
            daily();
          }}
        >
          <Sun />
          今日运势
        </button>
        <button
          className="voiceToggle"
          disabled={!data}
          aria-pressed={voice.on}
          aria-label="语音朗读"
          title={voice.on ? "关闭语音" : "开启语音 · " + service}
          onClick={() => voice.enable(!voice.on)}
        >
          {voice.on ? <Volume2 /> : <VolumeX />}
          {voice.on ? "静音" : "听他说"}
        </button>
      </div>
      <div className="sanBody">
        <section className="counsel" aria-label="与羊大师对话" ref={top}>
          <header>
            <div>
              <small>✦　未 羊　 ·　觉 醒 者</small>
              <h1>羊大师</h1>
            </div>
            <span className="presence">
              <AudioLines />
              {status}
            </span>
            <button
              title="对话记录"
              aria-label="对话记录"
              disabled={!!pending || !!interview}
              onClick={() => {
                voice.enable(false);
                T(!transcript);
              }}
            >
              {transcript ? <X /> : <History />}
            </button>
          </header>
          {!transcript && !pending && (
            <div className="voiceLabel">
              {voice.on ? (
                <button
                  disabled={voice.stage === "loading"}
                  onClick={voice.replay}
                >
                  <AudioLines />
                  {voice.label}
                  {voice.stage === "ready"
                    ? " · 再听一遍"
                    : speaking
                      ? " · 重播"
                      : ""}
                </button>
              ) : (
                <button disabled={!data} onClick={() => voice.enable(true)}>
                  <Volume2 />
                  {service === "device" ? "设备朗读" : service + " 合成语音"} ·
                  点击试听
                </button>
              )}
            </div>
          )}
          {interview && !pending ? (
            <BirthTalk
              current={interview}
              update={askBirth}
              skip={skipBirth}
              confirm={(v) => void send(interview.topic, v)}
              hasChart={!!data?.chart}
              ai={!!data?.ai && ai}
              busy={busy}
              error={error}
            />
          ) : transcript ? (
            <div className="log">
              <h2>{year} 年 · 与羊大师的对话</h2>
              {turns.length === 0 && (
                <p>聊过的内容会出现在这里。只有点保存，才会留到下次。</p>
              )}
              {turns.map((t, i) => (
                <div key={i}>
                  <b>我 · {t.q}</b>
                  <p>{t.text}</p>
                  {t.source && <small>{t.source}</small>}
                  {t.action && <p>行动建议 · {t.action}</p>}
                </div>
              ))}
              {goal && (
                <p>
                  我的行动 · {goal} {done ? "✓" : ""}
                </p>
              )}
              {turns.length > 0 && (
                <div className="sanLinks">
                  <button onClick={() => save()}>
                    <Bookmark />
                    保存到本机
                  </button>
                  <button onClick={() => window.print()}>
                    <Printer />
                    打印 / PDF
                  </button>
                </div>
              )}
              {saved && (
                <div className="memory">
                  <button onClick={() => resume(saved)}>
                    继续 {saved.date} 的记录
                  </button>
                  <button
                    aria-label="删除本机记录"
                    onClick={() => {
                      localStorage.removeItem(key);
                      M(undefined);
                      N("已删除本机保存的对话");
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              )}
              <button className="goldBtn" onClick={() => T(false)}>
                返回对话
              </button>
            </div>
          ) : (
            <>
              {intro && saved && (
                <button className="memory" onClick={() => resume(saved)}>
                  继续上次的对话 · {saved.date}
                  <ChevronRight />
                </button>
              )}
              {!intro && !ended && (
                <div className="mineLine">{pending || last.q}</div>
              )}
              <div
                aria-live="polite"
                className="masterWords"
                key={turns.length + String(ended) + pending}
              >
                {pending ? (
                  <>
                    <Orbit />
                    {ai && data?.ai
                      ? "正在听你的话，梳理" + year + "年的线索…"
                      : "让我想一想…"}
                  </>
                ) : ended ? (
                  closing
                ) : (
                  last.text
                )}
              </div>
              {!pending && (
                <>
                  {!ended && !profileConsent && (intro || last.basis) && (
                    <button
                      className="askPersonal"
                      disabled={!data || busy}
                      onClick={() => {
                        I("");
                        askBirth(begin(last.q || "整体运程"));
                      }}
                    >
                      <Orbit />
                      {intro
                        ? "看看我的个人运程"
                        : "结合我的生日，再看看这件事"}
                      <ChevronRight />
                    </button>
                  )}
                  {!ended && profileConsent && (
                    <div className="sanLinks chartActive">
                      <span>
                        ✦ 正在参考{birth ? "本次出生资料" : "已有档案"}
                      </span>
                      <button
                        onClick={() =>
                          askBirth(begin(last.q || "整体运程", "calendar"))
                        }
                      >
                        更正
                      </button>
                      <button onClick={reset}>清除并重新聊</button>
                    </div>
                  )}
                  {!ended && last.basis && (
                    <details key={turns.length} className="whySage">
                      <summary>
                        {last.basis.year} · {last.basis.topic}　为什么这样看？
                      </summary>
                      <p>
                        {last.basis.scope} · 属{last.basis.sign} ·{" "}
                        {last.basis.version}
                      </p>
                      <p>{last.basis.limits}</p>
                      {last.basis.factors.map((x) => (
                        <div key={x.key}>
                          <b>
                            {x.name}
                            {last.basis?.used?.includes(x.key)
                              ? " · 本轮侧重"
                              : ""}
                          </b>
                          <p>{x.value}</p>
                          <p>{x.hint}</p>
                        </div>
                      ))}
                      <small>
                        传统文化的象征解读，不能据此判断事情一定会发生。
                      </small>
                    </details>
                  )}
                  {((!ended && last.action) || (ended && action)) && (
                    <div className="takeaway">
                      <b>
                        <Sparkles />
                        给你的一小步
                      </b>
                      {last.action || action}
                      <button
                        onClick={() =>
                          goal === (last.action || action)
                            ? save(goal, !done)
                            : save(last.action || action, false)
                        }
                      >
                        <Check />
                        {goal === (last.action || action)
                          ? done
                            ? "已完成 · 撤销"
                            : "我做到了"
                          : "记为行动并保存对话"}
                      </button>
                      {!ended &&
                        last.action &&
                        !last.q.includes("七天计划") && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              void send("按刚才这一步，陪我做个七天计划")
                            }
                          >
                            <Sun />
                            帮我做个七天计划
                          </button>
                        )}
                    </div>
                  )}
                  {!ended ? (
                    <>
                      <div className={"replies" + (intro ? " initial" : "")}>
                        {last.options
                          .concat(intro ? ["其他 · 自己说"] : [])
                          .map((x, i) => {
                            const Icon = icons[i];
                            return (
                              <button
                                key={x}
                                disabled={!data || busy}
                                onClick={() =>
                                  intro && i === 7
                                    ? field.current?.focus()
                                    : void send(x)
                                }
                              >
                                {intro && Icon && <Icon />}
                                {x}
                                <ChevronRight />
                              </button>
                            );
                          })}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void send(input);
                        }}
                      >
                        <input
                          ref={field}
                          maxLength={400}
                          aria-label="想对羊大师说的话"
                          placeholder={
                            intro ? "也可以直接告诉我……" : "慢慢说，我在听……"
                          }
                          value={input}
                          onChange={(e) => I(e.target.value)}
                        />
                        <button
                          aria-label="发送"
                          disabled={!input.trim() || busy || !data}
                        >
                          <ArrowUp />
                        </button>
                      </form>
                      {!intro && (
                        <div className="sanLinks">
                          <button
                            disabled={busy}
                            onClick={() => void send(correction)}
                          >
                            {correction}
                          </button>
                          <button onClick={reset}>换个话题</button>
                          <button
                            onClick={() => {
                              F(true);
                            }}
                          >
                            {finish}
                          </button>
                        </div>
                      )}
                      {data &&
                        (data.chart ||
                          data.state.draws[data.day.date + "-0"] ||
                          data.state.readings.length > 0) && (
                          <details className="whySage">
                            <summary>
                              {profileConsent || cardConsent || castConsent
                                ? "已选择个人解读依据"
                                : "结合我的资料（可选）"}
                            </summary>
                            <p>
                              默认按羊年生肖解读。选中后，后续对话会使用对应推算结果。启用
                              AI 时会将这些结果提供给
                              OpenAI，原始生日和日记不会发送。取消后可换话题清除上文。
                            </p>
                            {data.chart && !birth && (
                              <label>
                                <input
                                  type="checkbox"
                                  checked={profileConsent}
                                  onChange={(e) =>
                                    allowProfile(e.target.checked)
                                  }
                                />
                                使用出生档案的推算结果
                              </label>
                            )}
                            {data.state.draws[data.day.date + "-0"] && (
                              <label>
                                <input
                                  type="checkbox"
                                  checked={cardConsent}
                                  onChange={(e) => allowCard(e.target.checked)}
                                />
                                使用今天已抽的牌
                              </label>
                            )}
                            {data.state.readings.length > 0 && (
                              <label>
                                <input
                                  type="checkbox"
                                  checked={castConsent}
                                  onChange={(e) => allowCast(e.target.checked)}
                                />
                                使用最近一次完整起卦
                              </label>
                            )}
                          </details>
                        )}
                      <div className="aiHint">
                        {data?.ai ? (
                          <label>
                            <input
                              type="checkbox"
                              checked={ai}
                              onChange={(e) => {
                                voice.enable(false);
                                A(e.target.checked);
                              }}
                            />
                            允许 OpenAI 参考本次对话（最近 8 轮）
                          </label>
                        ) : data ? (
                          "本地体验 · 未接入实时 AI"
                        ) : (
                          "正在连接…"
                        )}
                        <span>虚拟角色 · 仅供反思</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <button className="goldBtn" onClick={() => save()}>
                        <Bookmark />
                        保存这次对话到本机
                      </button>
                      <div className="sanLinks">
                        <button onClick={() => F(false)}>继续聊聊</button>
                        <button onClick={() => T(true)}>回看与导出</button>
                        <button onClick={reset}>
                          <RotateCcw />
                          新的对话
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          )}
          {note && <p role="status">{note}</p>}
          {error && !interview && <p role="alert">{error}</p>}
        </section>
      </div>
    </main>
  );
}
