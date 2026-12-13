import { LunarUtil } from "lunar-typescript";
import { util } from "iztro";
import { calendar, numerology, type chart } from "./engines";
import {
  branches,
  cards,
  figures,
  gua,
  guaAdvice,
  relation,
  signs,
  yearData,
  type Draw,
} from "./content";
import type { Turn } from "./guide";

type ProfileChart = ReturnType<typeof chart>;
type Extras = { chart?: ProfileChart; card?: Draw[number]; lines?: number[] };
export type Dialogue = { q: string; history: { q: string; text: string }[] };
const lenses = {
  财运: [
    "守住积累",
    "值得留意的是钱能不能留下来。给必要开销留个位置，储蓄才不容易被一次支出打断。",
    "一笔钱花得值不值，先看它替你守住了什么，再看有没有可以商量的部分。",
  ],
  事业: [
    "调整方向",
    "这一年，事业上的机会更值得从做熟的事里找。把最能体现你本事的那部分做出成果，让人看见。",
    "合作有机会替你分担压力，条件是先谈清谁做什么、贡献怎么算。",
  ],
  感情: [
    "听懂彼此",
    "这一年，关系里的转机可以从说清一个小小的期待开始。把一直在猜的那句话，换成一句温柔的询问。",
    "想靠近一个人，也要听听自己心里那点迟疑。先看对方怎么回应，再决定下一步。",
  ],
  人际: [
    "分清责任",
    "这一年，和人相处的功课是把好意和责任分开。帮得上忙，也要给自己留余地。",
    "先听听彼此到底需要什么，再谈谁来承担，能少掉许多猜测。",
  ],
  身心: [
    "留出余力",
    "这一年，照顾自己的重点在日常。先守住一段能真正休息的时间，比一下子改掉所有习惯容易。",
    "忙起来最先被挤掉的那点休息，值得你提前为它留个位置。",
  ],
  整体运程: [
    "重新定位",
    "这一年，先看哪些事值得你继续花力气。特别是做了很久、却越来越勉强的事，可以换个走法。",
    "听听别人的建议，也给自己一点安静的时间。越是重要的选择，越值得慢一点回应。",
  ],
} as const;
type Topic = keyof typeof lenses;
function topicOf({ q, history }: Dialogue): Topic {
  for (const text of [q, ...history.map((h) => h.q).reverse()]) {
    if (
      /修车|维修费|存钱|钱|财运|收入|守财|积累|开源|储蓄|攒钱|存款|积蓄|开销|预算|花费|账单|财富|现金流|报价|费用|储蓄|支出|进账/.test(
        text,
      )
    )
      return "财运";
    if (
      /工作|利润|事业|生意|客户|创业|薪|上班|升职|老板|职场|面试|学业|实习|读书/.test(
        text,
      )
    )
      return "事业";
    if (
      /感情|爱情|对象|伴侣|婚|相处|单身|约会|喜欢的人|分开|恋爱|桃花/.test(text)
    )
      return "感情";
    if (/朋友|家庭|家人|父母|同事|人际|拒绝/.test(text)) return "人际";
    if (/休息|睡|健康|运动|疲惫|生活习惯|身心/.test(text)) return "身心";
    if (/整体|综合/.test(text)) return "整体运程";
  }
  return "整体运程";
}
const gods: Record<string, string> = {
  比肩: "明确自己的边界",
  劫财: "分清共同支出",
  食神: "让熟练的本事持续发挥",
  伤官: "换个方法表达想法",
  正财: "留意稳定的日常积累",
  偏财: "分开看固定和临时资源",
  正官: "把责任和约定讲明白",
  七杀: "别一下揽太多压力",
  正印: "接住可靠的支持",
  偏印: "先学懂再决定",
};
const numbers: Record<number, string> = {
  1: "先自己走出第一步",
  2: "给协商和等待留空间",
  3: "把想法说具体",
  4: "建立能坚持的习惯",
  5: "为变化留余地",
  6: "照顾别人时也顾好自己",
  7: "先观察再下结论",
  8: "看清投入和回报",
  9: "把未完成的事收好尾",
  11: "听见顾虑，再找人核实",
  22: "把大目标拆成能做到的小步",
  33: "关心别人，也尊重自己的界限",
};
const stars: Record<string, string> = {
  太阴: "照看已有积累",
  天同: "主动安排自己的生活",
  天机: "靠计划和核实理清细节",
  巨门: "留意没说清的条件",
};
const palace: Record<string, string> = {
  命宫: "自己的取舍",
  兄弟: "同辈分工",
  夫妻: "伴侣间的沟通",
  子女: "照顾与陪伴",
  财帛: "日常收支",
  疾厄: "生活节奏",
  迁移: "出行和环境变化",
  仆役: "朋友与合作",
  交友: "朋友与合作",
  官禄: "工作安排",
  田宅: "居家安排",
  福德: "内心的安稳",
  父母: "长辈和支持",
};
function annualNumber(year: number) {
  const digits = String(year).split("").map(Number);
  const sum = digits.reduce((a, b) => a + b);
  let root = sum;
  while (root > 9) root = [...String(root)].reduce((a, b) => a + Number(b), 0);
  return { digits, sum, root };
}
export function fortune(input: Dialogue, extras: Extras = {}) {
  const { year, version } = yearData;
  const topic = topicOf(input),
    c = extras.chart;
  const anchor = year + "-07-01"; // A date safely inside the target solar year, never a birthday.
  const gz = calendar(anchor, 7).year,
    stem = gz[0],
    branch = branches.indexOf(gz[1]);
  const sign = c?.sign ?? 7;
  const same = sign === branch;
  const dayStem = c?.pillars[2]?.[0];
  const god = dayStem ? LunarUtil.SHI_SHEN[dayStem + stem] : undefined;
  const relationText = relation(sign, branch);
  const annualHint = same
    ? "回看自己惯常的做法，给原来的安排重新排次序"
    : relationText.includes("相冲")
      ? "为变化留出余地"
      : relationText.includes("六合")
        ? "在合作中明确分工"
        : yearData.themes[sign];
  const names = util.getMutagensByHeavenlyStem(
    stem as Parameters<typeof util.getMutagensByHeavenlyStem>[0],
  );
  const shifts = names.map((name, i) => {
    const natal = c?.zi?.palaces.find((p) =>
      p.stars.split(" · ").some((s) => s.startsWith(name)),
    )?.name;
    return {
      name,
      change: "禄权科忌"[i],
      natal,
      hint: stars[name] || ["资源", "责任", "学习", "疑点"][i],
    };
  });
  const shift =
    shifts[
      topic === "财运" ? 0 : topic === "事业" ? 2 : topic === "身心" ? 1 : 3
    ];
  const guaIndex = yearData.editorialHexagram - 1;
  const lines = extras.lines?.length === 6 ? extras.lines : undefined;
  const g = lines ? gua(lines) : guaIndex;
  const figure = figures[g];
  const number = annualNumber(year);
  const personal = c ? numerology(c.date, anchor).个人年 : undefined;
  const rhythm = numbers[personal?.value ?? number.sum] || numbers[number.root];
  const archetypes = yearData.tarotIds.map((id) => cards[id]);
  const draw = extras.card;
  const selected = draw ? cards[draw.id] : undefined;
  const cardHint = selected
    ? draw?.rev
      ? selected.reversed
      : selected.upright
    : archetypes.map((t) => t.key).join("与");
  const factors = [
    {
      key: "bazi",
      name: "岁运与生肖",
      value: [
        gz,
        yearData.description.split("｜")[0].trim(),
        relationText,
        god && "日干" + dayStem + "见" + stem + "为" + god,
      ]
        .filter(Boolean)
        .join(" · "),
      hint: god ? annualHint + "，" + gods[god] : annualHint,
    },
    {
      key: "ziwei",
      name: "年度四化",
      value: shifts
        .map(
          (s) =>
            s.name +
            "化" +
            s.change +
            (s.natal ? "（本命" + s.natal + "）" : ""),
        )
        .join("、"),
      hint: shift.hint + "，" + shifts[shift.change === "忌" ? 2 : 3].hint,
    },
    {
      key: "iching",
      name: lines ? "上次完整起卦" : "编辑选定的年度象征",
      value:
        figure.upper +
        figure.lower +
        figure.name +
        (lines
          ? " · " + lines.join(" ") + " → " + figures[gua(lines, true)].name
          : "（非推排值年卦）"),
      hint: guaAdvice[g],
    },
    {
      key: "number",
      name: personal ? "年度数字与个人年" : "年度数字",
      value:
        number.digits.join(" + ") +
        " = " +
        number.sum +
        " / " +
        number.root +
        (personal ? "，个人年 " + personal.value : ""),
      hint: rhythm,
    },
    {
      key: "tarot",
      name: selected ? "今天已抽的牌" : "年度牌意（没有代抽）",
      value: selected
        ? selected.name + (draw?.rev ? "逆位" : "正位")
        : archetypes.map((t) => t.name).join("、"),
      hint: cardHint,
    },
  ];
  const arc = input.history.filter(
    (t) => t.text.includes(String(year)) && t.text.includes(topic),
  ).length;
  const area = lenses[topic];
  const focus =
    topic === "财运" &&
    shift.name === "太阴" &&
    shift.change === "禄" &&
    /修车|维修|存钱|积蓄|存款|储蓄/.test(input.q)
      ? "稳住积累"
      : area[0];
  const emphasis = selected
    ? "今天这张牌提醒你，" + cardHint
    : lines
      ? guaAdvice[g]
      : god
        ? gods[god]
        : personal
          ? rhythm
          : arc % 2
            ? shift.hint
            : annualHint;
  const place = shift.natal && palace[shift.natal];
  const detail = place ? "也可以从" + place + "这件事入手。" : "";
  const line =
    topic === "财运" && /开源|收入机会|增加收入/.test(input.q)
      ? "想多一份进账，机会可以从熟人真正需要的服务里找。先问清需求、谈妥回报，再决定要不要多接一份活。"
      : area[1 + (arc % 2)];
  const rationale = [
    factors[0].hint,
    shift.hint,
    guaAdvice[g],
    rhythm,
    cardHint,
  ];
  return {
    year,
    version,
    sign: signs[sign],
    topic,
    focus,
    line,
    emphasis,
    detail,
    arc,
    factors,
    rationale,
    scope: c ? "已授权的个人资料" : "生肖年度参考",
    limits: !c
      ? "仅按所选生肖解读，没有使用个人出生资料。"
      : !c.pillars[3]
        ? "时辰未知，未排时柱和个人紫微宫位。"
        : !c.zi
          ? "缺少必要参数，未排个人紫微宫位。"
          : "四化标注对应本命宫位，供反思参考。",
  };
}
export type Fortune = ReturnType<typeof fortune>;
export type Basis = { used?: string[] } & Pick<
  Fortune,
  "year" | "version" | "sign" | "scope" | "limits" | "topic" | "factors"
>;
export function basis({
  year,
  version,
  sign,
  scope,
  limits,
  topic,
  factors,
}: Fortune): Basis {
  return { year, version, sign, scope, limits, topic, factors };
}
export function supportOnly(q: string) {
  return /只想听|只想说|先听|听我说|想倾诉|抱抱|鼓励|安慰|别分析|不想分析|七天计划|第一步拆小/.test(
    q,
  );
}
export function repairCase({ history, q }: Dialogue) {
  return (
    /修车|维修费|汽车保养/.test(q) ||
    (/存钱|储蓄|积蓄|预算|攒钱|开销|修理|报价/.test(q) &&
      history.slice(-3).some((h) => /修车|维修费/.test(h.q)))
  );
}
export function readingText(f: Fortune, input: Dialogue) {
  const { year, topic, focus, arc } = f;
  const care = repairCase(input) && topic === "财运";
  const personal = f.scope === "已授权的个人资料";

  let text = care
    ? arc % 2
      ? "说到守财，" +
        year +
        " 年还有一层提醒，钱花出去之前，把含糊的地方问明白。修车时分清哪些关系到安全、哪些可以另约时间，你就多了一点安排的余地。"
      : "你担心的是，好不容易攒起来的钱，会不会又留不住了。\n\n" +
        year +
        " 年，属" +
        f.sign +
        "的财运，我会把重点放在「" +
        focus +
        "」。修车这笔开销，不能说明你接下来财运差。存下的钱能在需要时护住生活，也是守财的一部分。"
    : year + " 年 · 属" + f.sign + "的" + topic + "\n" + f.line;
  if (
    personal ||
    f.factors[2].name === "上次完整起卦" ||
    f.factors[4].name === "今天已抽的牌"
  )
    text += "\n" + f.emphasis + "。" + f.detail;
  return text;
}
export function localReading(
  input: Dialogue,
  f: Fortune,
  original: Pick<Turn, "text" | "action" | "options">,
) {
  if (supportOnly(input.q)) return original;
  if (f.topic === "财运" && /开源|收入机会|增加收入/.test(input.q))
    return {
      text:
        readingText(f, input) +
        "\n你更倾向于把手里的本事做深，还是试一种新做法？",
      action: "问一位熟悉你的人，哪项小事他最愿意请你帮忙。",
      options: ["我想看看合作机会", "我想回头看看守财"],
    };
  if (repairCase(input) && f.topic === "财运")
    return {
      text:
        readingText(f, input) +
        "\n你更想看看怎样守住积蓄，还是接下来怎么安排收入？",
      action: "给下次保养单独留一格，让日常储蓄照常继续，哪怕这次只存一点。",
      options: ["我想看怎么守住积蓄", "我想了解收入机会", "我想聊聊最近的压力"],
    };
  return {
    ...original,
    text:
      readingText(f, input) +
      "\n\n" +
      original.text.replace(/^\d+ 年，属羊的年度主题是「重新定位」。/, ""),
  };
}
