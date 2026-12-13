import { declared, isHost, portraits } from "../../lib/duo";
import { basis, fortune, localReading, supportOnly } from "../../lib/fortune";
import { permit, voiceService } from "../../lib/voice";
import { request, mentor, protect } from "../../lib/mentor";
import { demo } from "../../lib/guide";
import { reading } from "../../lib/reading";
import { topics } from "../../lib/outlook";
import { configured, reserve, settings } from "../../lib/provider";
import { subscribe, pushEnabled } from "../../lib/reminders";
import { catalog, published } from "../../lib/editor";
import { cookies } from "next/headers";
import { randomUUID, createHash } from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { read, write, remote } from "../../lib/store";
import { profile, initial, chart, calendar, today } from "../../lib/engines";
import { draw, cast } from "../../lib/random";
import { xp, cards, signs, hex } from "../../lib/content";
import { explain, risky } from "../../lib/oracle";
import type { State, View } from "../../lib/state";
const fail = (error: string) => Response.json({ error }, { status: 400 });
export async function POST(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("请求无效");
  try {
    const raw = await req.text();
    if (raw.length > 12000) return fail("内容太长");
    const { op, v } = JSON.parse(raw),
      jar = await cookies();
    let token = jar.get("d365")?.value;
    if (!token) {
      token = randomUUID();
      jar.set("d365", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: req.headers.get("x-forwarded-proto") === "https",
        maxAge: 31536000,
        path: "/",
      });
    }
    let id = createHash("sha256").update(token).digest("hex");
    const auth = req.headers.get("authorization");
    if (auth && !remote) return fail("Supabase 服务端未配置");
    if (remote && auth) {
      const { data } = await remote.auth.getUser(auth.slice(7));
      if (!data.user) return fail("请重新登录");
      id = data.user.id;
    }
    const prev = await read(id);
    const s: State = prev?.body ?? {
      profile: initial,
      joined: false,
      awards: {},
      draws: {},
      lines: [],
      readings: [],
      journal: {},
      saved: {},
      messages: [],
      usage: {},
      tokens: 0,
      expires: "",
      bills: [],
      disabled: false,
    };
    if (op === "profile") {
      s.profile = profile.parse(v);
      s.joined = true;
    }
    if (
      !Intl.supportedValuesOf("timeZone").includes(s.profile.tz) &&
      ![
        "Asia/Kuala_Lumpur",
        "Asia/Singapore",
        "Asia/Shanghai",
        "Asia/Taipei",
        "Asia/Hong_Kong",
      ].includes(s.profile.tz)
    )
      return fail("无效时区");
    const p = s.profile,
      date = today(p.tz),
      d = Temporal.PlainDate.from(date),
      c = chart(p, date);
    if (c) p.sign = c.sign;
    const { body: db } = await catalog(),
      { prices } = db;
    const day = published(db, date, p.sign),
      premium = s.expires > date;
    if (op === "push") await subscribe(id, v, p.tz);
    const cfg = (await settings()).body.current,
      enabled = configured(cfg);
    const out: View = {
      voiceService: voiceService(enabled),
      pushEnabled,
      account: !!auth,
      media: Object.fromEntries(
        Object.entries(db.media).filter(([, x]) => x.release <= today()),
      ),
      state: s,
      day,
      days: Array.from({ length: 12 }, (_, i) => published(db, date, i)),
      chart: c,
      prices,
      ai: enabled,
      admin: false,
    };
    if (op === "calendar") {
      const sign =
        typeof v === "string"
          ? p.sign
          : z.number().int().min(0).max(11).parse(v.sign);
      out.calendarSign = sign;
      const start = Temporal.PlainDate.from(
        z
          .string()
          .regex(/^(?:19\d\d|20\d\d|2100)-\d\d-01$/)
          .parse(typeof v === "string" ? v : v.start),
      );
      out.calendar = Array.from({ length: start.daysInMonth }, (_, i) =>
        published(db, start.add({ days: i }).toString(), sign),
      );
    }
    function award(task: keyof typeof xp) {
      const period =
        task === "周读"
          ? d.subtract({ days: d.dayOfWeek - 1 }).toString()
          : task === "月目标"
            ? date.slice(0, 7)
            : date;
      s.awards[period + task] = xp[task];
    }
    if (op === "task")
      award(z.enum(["签到", "阅读", "行动", "周读", "月目标"]).parse(v));
    if (op === "plan") {
      const request = z
        .object({
          date: z.literal(date),
          sign: z.number().int().min(0).max(11),
          topic: z.enum(topics),
          mode: z.enum(["choose", "done", "clear"]),
        })
        .parse(v);
      const { sign, topic, mode } = request;
      const plans = (s.plans ??= {});
      const current = plans[date];
      if (mode === "choose") {
        const action = reading(sign, out.days[sign]).areas[topic].action;
        if (action !== v.action) return fail("建议已更新，请刷新后再选");
        if (current) return fail("今天已经选过了，先取消再换一个吧");
        plans[date] = { sign, topic, action, done: false };
      } else {
        if (!current || current.sign !== sign || current.topic !== topic)
          return fail("请刷新后再试");
        if (mode === "clear") delete plans[date];
        else {
          current.done = true;
          award("行动");
        }
      }
    }
    if (op === "journal" && !s.disabled) {
      const fields = z.array(z.string().max(1000)).length(6).parse(v);
      if (!fields.join("").trim()) return fail("请先记录心情或写一点感想");
      s.journal[date] = fields;
      if (fields.slice(1).join("").trim()) award("反思");
    }
    if (op === "disable") s.disabled = !s.disabled;
    if (op === "delete") delete s.journal[z.iso.date().parse(v)];
    if (op === "save") {
      const k = z.string().min(1).max(100).parse(v);
      if (Object.hasOwn(s.saved, k)) delete s.saved[k];
      else if (!Object.hasOwn(Object.prototype, k)) s.saved[k] = date;
    }
    if (op === "draw") {
      const spread = z.number().int().min(0).max(5).parse(v);
      if (spread && !premium) return fail("多张牌阵需要 Premium 测试会员");
      s.draws[date + "-" + spread] ??= draw(spread ? 3 : 1);
    }
    if (op === "cast") {
      if (s.lines.length === 6) s.lines = [];
      s.lines.push(cast());
      if (s.lines.length === 6)
        s.readings = [s.lines, ...s.readings].slice(0, 100);
    }
    if (op === "buy" && !premium) {
      const i = z.number().int().min(0).max(2).parse(v);
      s.expires = d.add({ months: [1, 3, 12][i] }).toString();
      s.bills.unshift(
        date + " · Sandbox RM " + prices[i].toFixed(2) + " · 到期 " + s.expires,
      );
    }
    if (op === "refund" && premium) {
      s.expires = "";
      s.bills.unshift(date + " · 已模拟退款");
    }
    if (op === "clear") s.messages = [];
    let rev = prev?.revision || 0;
    if (op === "mentor") {
      const input = request.parse(v);
      const { q, history } = input;
      const safety = protect(q);
      let activeChart = v.profileConsent === true ? c : null;
      if (v.profileConsent === true && v.birthSession !== undefined) {
        const supplied = profile
          .pick({
            birth: true,
            lunar: true,
            leap: true,
            time: true,
            approximate: true,
            tz: true,
            sex: true,
          })
          .extend({ birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
          .parse(v.birthSession);
        try {
          activeChart = chart({ ...initial, ...supplied }, today(supplied.tz));
        } catch {
          return fail("这组日期、闰月或当地时间对不上。我们再核对一下好吗？");
        }
      }
      const host = isHost(v.host) ? v.host : 7;
      if (
        !safety &&
        v.offerSwitch === true &&
        activeChart &&
        isHost(activeChart.sign) &&
        (isHost(v.stated)
          ? activeChart.sign !== v.stated
          : activeChart.sign !== host)
      ) {
        return Response.json(
          { ...out, handoff: activeChart.sign },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      }
      const f = fortune(input, {
        sign: declared(q) ?? (isHost(v.sign) ? v.sign : host),
        chart: activeChart,
        card: v.cardConsent === true ? s.draws[date + "-0"]?.[0] : undefined,
        lines: v.castConsent === true ? s.readings[0] : undefined,
      });
      const respond = (
        source: string,
        reply: { text: string; action: string; options: string[] },
        used?: string[],
      ) =>
        Response.json(
          {
            ...out,
            turn: {
              q,
              ...reply,
              host,
              source,
              ticket: permit(reply.text),
              basis:
                safety || supportOnly(q) ? undefined : { ...basis(f), used },
            },
          },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      if (safety)
        return respond("安全提醒", { text: safety, action: "", options: [] });
      const fallback = (reason: string) => {
        const reply = localReading(
          input,
          f,
          demo(
            history.map((h) => h.q),
            q,
          ),
        );
        if (!supportOnly(q)) {
          if (host !== 7)
            reply.text = "我想" + portraits[host].lens + "。\n" + reply.text;
          if (!activeChart && !f.arc && f.sign !== "羊")
            reply.text =
              portraits[signs.indexOf(f.sign)].focus + "\n" + reply.text;
          reply.text = reply.text.slice(0, 480);
          if (host === 8 && f.topic === "事业" && !f.arc) {
            reply.action =
              "挑一件最费时间的日常工作，试个新做法，明天对比一下效果。";
          }
        }
        return respond(reason, reply);
      };
      if (!enabled || v.consent !== true) return fallback("本地体验");
      const counter = "mentor-" + today();
      if ((s.usage[counter] || 0) >= (premium ? 30 : 10))
        return fallback("今日 AI 对话已用完 · 本地体验");
      try {
        await reserve(id, cfg);
      } catch {
        return fallback("AI 忙碌 · 本地体验");
      }
      s.usage[counter] = (s.usage[counter] || 0) + 1;
      await write(id, s, rev++);
      try {
        const result = await mentor(input, date, cfg, f, host);
        s.tokens += result.tokens;
        await write(id, s, rev).catch(() => {});
        return respond("OpenAI", result.reply, result.used);
      } catch {
        return fallback("AI 暂不可用 · 本地体验");
      }
    }
    if (op === "chat") {
      const q = z.string().trim().min(1).max(400).parse(v.q);
      if ((s.usage[date] || 0) >= (premium ? 30 : 5))
        return fail("已达到今日对话上限");
      s.usage[date] = (s.usage[date] || 0) + 1;
      await write(id, s, rev++);
      const facts =
        v.consent === true
          ? {
              date,
              生肖: signs[p.sign],
              日干支: day.gz,
              主题: day.theme,
              八字: c?.pillars,
              命宫: c?.zi?.soul,
              数字: c?.numbers.个人日.value,
              牌: s.draws[date + "-0"]?.map(
                (x) => cards[x.id].name + (x.rev ? "逆位" : "正位"),
              ),
              象征卦: hex[day.hex],
            }
          : { date };
      let reply =
        "请结合现实证据和合资格专业人士的意见，不宜依赖象征解读作重大决定。";
      if (!risky.test(q)) {
        reply =
          "本地反思练习 · " +
          (v.consent === true
            ? day.theme + "。" + day.action + "。"
            : "先写下你能确定的事实和仍待核实的假设。") +
          "\n" +
          (/感情|沟通|关系/.test(q)
            ? "如果用「我感到」开始对话，你想让对方知道什么？"
            : /工作|事业/.test(q)
              ? "本周哪一个可交付的成果能检验你的想法？"
              : "今天能迈出的最小一步是什么？");
        if (enabled)
          try {
            await reserve(id, cfg);
            const r = await explain(q, facts, cfg);
            reply = r.answer;
            s.tokens += r.tokens;
          } catch {
            reply = "AI 暂不可用，请稍后再试。";
          }
      }
      s.messages.push([
        q,
        reply +
          (v.consent === true ? "\n参考了你授权的资料。" : "") +
          "\n建议仅供参考。",
      ]);
      s.messages = s.messages.slice(-50);
    }
    if (!prev || !["load", "calendar"].includes(op)) await write(id, s, rev);
    return Response.json(out, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return fail("操作未完成，请检查日期、闰月和时区，或刷新重试。");
  }
}
