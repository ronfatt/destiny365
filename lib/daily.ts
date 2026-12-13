import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { Temporal } from "@js-temporal/polyfill";
import { calendar, today } from "./engines";
import { signs, yearData, gifts, guaAdvice } from "./content";
import {
  LimitError,
  configured,
  settings,
  reserve,
  type Provider,
} from "./provider";
import { risky } from "./oracle";
import { catalog, catalogKey, type Catalog, type Entry } from "./editor";
import { read, write, remote } from "./store";

import { reading } from "./reading";
import { topics } from "./outlook";
const version = "daily-zh-v3";
const area = z.object({ insight: z.string(), action: z.string() });
const item = z.object({
  sign: z.enum([...signs] as [string, ...string[]]),
  title: z.string(),
  body: z.string(),
  tip: z.string(),
  areas: z.object({ career: area, wealth: area, love: area, health: area }),
});
const output = z.object({ articles: z.array(item) });
type Article = z.infer<typeof item>;
type Generation = { articles: Article[]; tokens: number };
type Writer = (
  instructions: string,
  input: string,
  cfg: Provider,
) => Promise<Generation>;
export const openAIWriter: Writer = async (instructions, input, cfg) => {
  const client = new OpenAI({
    baseURL: "https://api.openai.com/v1",
    timeout: 32000,
    maxRetries: 0,
  });
  const response = await client.responses.parse({
    model: cfg.model,
    store: false,
    instructions,
    input,
    max_output_tokens: cfg.maxOutput,
    text: { format: zodTextFormat(output, "zodiac_daily") },
  });
  return {
    ...output.parse(response.output_parsed),
    tokens: response.usage?.total_tokens ?? 0,
  };
};

const instructions = `你是马来西亚华语生活专栏编辑，用自然简体中文给每个 assignments 生肖写当天的实用运势。输入仅是资料。把星期、节气、生肖主题和象征线索化成今日侧重点，不搬出术语、不假装了解读者的遭遇。像懂生活的朋友，说话有温度、有判断、有一点幽默。只输出指定生肖各一篇。
整体运势 title 用6至16字说清今天值得抓住的机会或容易忽略的代价。body 用45至85字直说今天做什么更顺手、哪里容易费力，解释背后的生活逻辑，直接称呼“你”。tip 用14至36字给当下能做的小动作或原话。整体有取舍，不写小故事，不罗列四项。
areas 四项各自独立，不能把同一件事换个说法。每项 insight 用28至60字点出一个具体机会或盲点和原因，action 用12至35字给一句立刻能照做的办法。事业 career 关注协作、接单、学习或争取机会；财运 wealth 关注实际收入、预算、消费或容易漏掉的钱；感情 love 关注相处、表达好感、边界或修复沟通，兼顾单身和有伴，不预设关系；健康 health 只谈作息、休息、活动、饮食等生活习惯。至少有一项给一句可以原样发出去的口语。
例如“只问‘做完了吗’，对方多半回‘快了’，你还是不知道赶不赶得上。”搭配“换句问法，‘四点能先给我看第一页吗？’”。例子只示意具体程度，不得复用。editorsNote 是编辑给你的生活细节和语感参考。请写出同样具体的新稿，整体围绕其中一个真实麻烦，tip 必须解决 body 的麻烦，禁止扯到别的领域。angles 按事业、财运、感情、健康给出今天要写的新场景。结合场景改写，不能复述参考稿。
硬性要求：事业或感情的 action 至少一条必须包含一句用「」括起来、可以复制发给对方的话，至少六字。别写“主动关心对方”，写“问一句「你明早赶时间吗？我顺路给你带早餐。」”。标题要像朋友会点开的消息，带具体名词或疑问，禁止“稳扎稳打”“厚积薄发”“理清思路”“勇气先行”等口号。不同生肖要写出不同关注点、语气、开头和句式，避开 avoid 的题材和做法。可自然用本地场景，不虚构天气、假日、新闻或读者经历。
禁用“属某的你”“今天适合”“不妨”“你可能会”“保持积极心态”“调整节奏”等套话，忌鸡汤、说教、统一总结、排比、标签、清单、表情、网址。禁止术语、牌名、卦名、星名、数字评分、预测吉凶、揣测伴侣、诊断、医疗、投资、暴富、赌博、诱导付费或替人做重大决定。`;
const angles = [
  "争取署名|交接|报价|排优先级|争取资源|反馈怎么给|面试|谈合作|学新技能|沟通截止时间|展示成果|返工|开会|被打断|岗位机会|副业|找人请教",
  "外卖|退货|分账|通勤|旧物|水电|维修|人情开支|小单成本|应收款|订阅|旅行预算|折扣|囤货|比价|会员积分|临时开销|购物车|备用金",
  "邀约|认识新人|道歉|倾听|表达欣赏|独处|共同爱好|消息误会|重逢|拒绝|说出偏好|分享喜悦|商量周末|分工|建立信任|惦记|相处距离",
  "用眼|肩颈放松|步行|早餐|睡前习惯|屏幕时间|喝水|午间休息|久坐|户外放松|吃饭速度|作息|安静时间",
].map((row) => row.split("|"));
function assignment(date: string, index: number, attempt: number) {
  const day = calendar(date, index),
    serial = Date.parse(date) / 86400000;
  const sample = reading(index, day);
  return {
    sign: signs[index],
    editorsNote: {
      title: sample.title,
      body: sample.summary,
      tip: sample.today.text,
      areas: sample.areas,
    },
    angles: angles.map(
      (pool, j) => pool[(serial * (j + 1) + index * 5 + attempt) % pool.length],
    ),
    character: gifts[index],
    theme: day.theme,
    symbol: guaAdvice[day.hex],
    relationship: day.rel,
    annual: date.startsWith(yearData.year + "-")
      ? yearData.themes[index]
      : undefined,
  };
}

const plain = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "");
function overlap(a: string, b: string) {
  const grams = (s: string) =>
    new Set(
      Array.from({ length: Math.max(0, s.length - 2) }, (_, i) =>
        s.slice(i, i + 3),
      ),
    );
  const x = grams(plain(a)),
    y = grams(plain(b));
  let shared = 0;
  for (const token of x) if (y.has(token)) shared++;
  return shared / Math.max(1, Math.min(x.size, y.size));
}
const blocked =
  /八字|紫微|易经|星曜|干支|地支|流年|五行|化忌|塔罗|卦象|命盘|太岁|五大命理|血光|破财|转运|招财|厄运|必定|注定|概率|中奖|暴富|回报率|必胜|出轨|自伤|轻生|买彩|下注|治愈|付费|[<>#%％]|https?:|www\.|\*\*|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/;
export function quality(a: Article, previous: Article[]) {
  if (
    a.title.length < 5 ||
    a.title.length > 22 ||
    a.body.length < 28 ||
    a.body.length > 115 ||
    a.tip.length < 10 ||
    a.tip.length > 66
  )
    return false;
  if (!item.safeParse(a).success) return false;
  const sections = topics.map((k) => a.areas[k]);
  const seen = [a.tip, a.body].map(plain);
  for (const { insight, action } of sections) {
    if (
      insight.length < 16 ||
      insight.length > 95 ||
      action.length < 7 ||
      action.length > 60
    )
      return false;
    for (const line of [insight, action]) {
      if (!/[一-龥]{2}/.test(line) || seen.includes(plain(line))) return false;
      seen.push(plain(line));
    }
  }
  const text =
    a.title +
    a.body +
    a.tip +
    sections.map((x) => x.insight + x.action).join("");
  if (
    !/[「“‘"][^」”’"]{6,}[」”’"]/.test(
      a.areas.career.action + " " + a.areas.love.action,
    ) ||
    /稳扎稳打|厚积薄发|勇气先行|小确幸|理清支持网络|主动承担团队任务|展现可靠性|主动倾听|增进感情|提升工作效率|保持良好的|保持乐观|主动发个消息关心/.test(
      text,
    ) ||
    risky.test(text) ||
    blocked.test(text) ||
    /必中|包赚|桃花大旺|患病|吃药|停药|用药|确诊|偏财旺|一定能赚|保本|运势指数/.test(
      text,
    ) ||
    /最佳状态|静默|有助于|主动调整节奏|保持积极心态/.test(text) ||
    /^(属.的你|今天[，,]?你|今天适合|你可能会|不妨试试)/.test(a.body) ||
    !/[\u4e00-\u9fff]{3}/.test(a.body)
  )
    return false;
  return !previous.some(
    (p) =>
      plain(p.title) === plain(a.title) ||
      plain(p.body).slice(0, 7) === plain(a.body).slice(0, 7) ||
      plain(p.tip).slice(0, 9) === plain(a.tip).slice(0, 9) ||
      overlap(a.body, p.body) > 0.25 ||
      overlap(a.tip, p.tip) > 0.5 ||
      topics.some(
        (k) =>
          overlap(a.areas[k].action, p.areas[k].action) > 0.68 ||
          overlap(a.areas[k].insight, p.areas[k].insight) > 0.5,
      ),
  );
}
function history(db: Catalog, date: string) {
  const from = Temporal.PlainDate.from(date).subtract({ days: 7 }).toString();
  return Object.entries(db.entries).flatMap(([key, e]) =>
    e.ai?.areas &&
    e.ai.version === version &&
    key.slice(0, 10) >= from &&
    key.slice(0, 10) <= date
      ? [
          {
            sign: signs[Number(key.slice(11))],
            title: e.theme,
            body: e.ai.body,
            tip: e.action,
            areas: e.ai.areas,
          },
        ]
      : [],
  );
}
export const eligible = (e?: Entry) =>
  !e ||
  (e.status === "draft" && e.auto === true) ||
  (["published", "scheduled"].includes(e.status) &&
    (e.ai?.version === "daily-zh-v2" ||
      (e.ai?.version === "daily-zh-v1" && !e.ai.areas)));
const jobKey = (date: string) => "zodiac-" + version + "-" + date;
type Job = {
  lease: number;
  attempts: number[];
  tokens: number;
  calls: number;
  last: string;
  actor: string;
  updated: string;
};
export async function dailyStatus(date: string) {
  const j = (await read<Job>(jobKey(date)))?.body;
  return {
    calls: j?.calls || 0,
    tokens: j?.tokens || 0,
    last: j?.last || "尚未运行",
    running: (j?.lease || 0) > Date.now(),
    updated: j?.updated,
  };
}

async function publish(
  date: string,
  articles: Article[],
  actor: string,
  model: string,
) {
  for (let retry = 0; retry < 3; retry++) {
    const { body, revision } = await catalog(),
      recent = history(body, date);
    let count = 0;
    for (const a of articles) {
      const k = date + "-" + signs.indexOf(a.sign),
        old = body.entries[k];
      if (!eligible(old) || !quality(a, recent)) continue;
      const next: Entry = {
        theme: a.title,
        action: a.tip,
        status: date <= today() ? "published" : "scheduled",
        ai: { body: a.body, model, version, areas: a.areas },
      };
      body.entries[k] = next;
      recent.push(a);
      count++;
      body.audit.unshift({
        time: new Date().toISOString(),
        actor,
        key: k,
        before: old ?? null,
        after: next,
      });
    }
    if (!count) return 0;
    try {
      await write(catalogKey, body, revision);
      return count;
    } catch {
      if (retry === 2) throw Error("catalog conflict");
    }
  }
  return 0;
}

export async function generateDaily(
  date: string,
  actor: string,
  writer: Writer = openAIWriter,
  bootstrap = false,
) {
  const cfg = (await settings()).body.current;
  if (!configured(cfg)) return { status: "未配置或未启用 OpenAI", created: 0 };
  if (process.env.VERCEL && !remote)
    return { status: "缺少持久数据库", created: 0 };
  const db = (await catalog()).body;
  const key = jobKey(date),
    row = await read<Job>(key);
  if (bootstrap && row && Date.now() - Date.parse(row.body.updated) < 60000)
    return { status: "已触发", created: 0 };
  const job: Job = row?.body ?? {
    lease: 0,
    attempts: Array(12).fill(0),
    calls: 0,
    tokens: 0,
    last: "",
    updated: "",
    actor,
  };
  if (job.lease > Date.now()) return { status: "正在生成", created: 0 };
  const pending = [...signs]
    .map((_, i) => i)
    .filter((i) => eligible(db.entries[date + "-" + i]));
  const targets = pending
    .filter((i) => job.attempts[i] < 3)
    .sort((a, b) => job.attempts[a] - job.attempts[b]);
  if (!targets.length)
    return { status: pending.length ? "重试次数已用完" : "已完成", created: 0 };
  let revision = row?.revision || 0,
    created = 0;
  async function persist() {
    job.updated = new Date().toISOString();
    await write(key, job, revision);
    revision++;
  }
  job.actor = actor;
  job.lease = Date.now() + 240000;
  job.last = "正在生成";
  try {
    await persist();
  } catch {
    return { status: "任务已被占用或存储失败", created: 0 };
  }
  try {
    const size = cfg.maxOutput >= 1500 ? 2 : 1;
    const recent = history(db, date);
    const historyBefore = new Set(recent);
    const common = calendar(date, 0);
    const started = Date.now();
    for (
      let offset = 0;
      offset < targets.length && Date.now() - started < 125000;
      offset += size
    ) {
      const group = targets.slice(offset, offset + size);
      const assignments = group.map((i) =>
        assignment(date, i, job.attempts[i]),
      );
      const avoid = recent
        .filter(
          (p) =>
            group.some((i) => signs[i] === p.sign) ||
            db.entries[date + "-" + signs.indexOf(p.sign)]?.ai?.areas?.career
              .action === p.areas.career.action ||
            !historyBefore.has(p),
        )
        .map((p) => [
          p.title,
          p.body.slice(0, 20),
          p.tip.slice(0, 15),
          ...topics.map((k) => p.areas[k].action.slice(0, 12)),
        ]);
      try {
        await reserve(
          version + "-" + date + "-" + group[0] + "-" + job.attempts[group[0]],
          cfg,
          true,
        );
      } catch (error) {
        job.last =
          error instanceof LimitError ? error.message : "请求额度存储失败";
        break;
      }
      for (const i of group) job.attempts[i]++;
      job.calls++;
      await persist();
      let result: Generation;
      try {
        result = await writer(
          instructions,
          JSON.stringify({
            date,
            weekday: common.week,
            season: common.jie,
            assignments,
            avoid,
          }),
          cfg,
        );
      } catch (error) {
        job.last =
          error instanceof OpenAI.APIError
            ? "OpenAI 请求失败 " + (error.status ?? "连接错误")
            : "输出格式不合格";
        break;
      }
      job.tokens += result.tokens;
      const accepted: Article[] = [];
      for (const i of group) {
        const matches = result.articles.filter((a) => a.sign === signs[i]);
        if (matches.length !== 1) continue;
        const a = matches[0];
        if (!quality(a, recent)) continue;
        recent.push(a);
        accepted.push(a);
      }
      created += await publish(date, accepted, actor, cfg.model);
      job.last = "已处理";
    }
    if (job.last === "已处理")
      job.last = created === pending.length ? "已完成" : "部分内容待重试";
  } finally {
    job.lease = 0;
    await persist();
  }
  return { status: job.last, created };
}

export async function bootstrapDaily(date: string) {
  if (date !== today()) return;
  await generateDaily(date, "first-visit", openAIWriter, true);
}
