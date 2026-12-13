import { signs } from "./content";
import { year, welcome } from "./guide";

export type Host = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export function isHost(n: unknown): n is Host {
  return (
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n < signs.length
  );
}
export const hosts = Array.from(signs, (_, i) => i).filter(isHost);
export const hostName = (n: Host) => signs[n] + "大师";

// In earthly branch order. A host changes the delivery, never the chart.
export const portraits = [
  {
    voice: "echo",
    speed: 0.99,
    tint: "#6ca8ef",
    style: "冷静机敏，语气轻巧",
    lens: "帮你发现容易漏掉的细节",
    ask: "有件事，旁人看着没什么，你却总觉得哪里不太对吗？",
    focus: "先别急着亮底牌，看看对方答应的小事有没有做到。",
  },
  {
    voice: "onyx",
    speed: 0.9,
    tint: "#e5a04f",
    style: "声音厚实，朴素可靠",
    lens: "陪你找出哪一步能走得更稳",
    ask: "这一路你扛了不少吧？要是能先卸下一件事，你会选哪件？",
    focus: "有些老办法很费劲。留住有用的部分，最吃力的那一步可以换个做法。",
  },
  {
    voice: "ash",
    speed: 1.01,
    tint: "#ed8156",
    style: "爽朗果断，直率但不施压",
    lens: "陪你找出值得争取的机会",
    ask: "有没有一件事，你想试很久了，还差一点勇气？",
    focus: "要争取的东西，先让人看见你的本事，再把想法说出来。",
  },
  {
    voice: "shimmer",
    speed: 0.93,
    tint: "#7acfb3",
    style: "温柔细腻，留出倾听的停顿",
    lens: "陪你听清自己没说出口的需要",
    ask: "先坐一会儿吧。最近最想有人懂你的，是哪件事？",
    focus: "有些事可以找人一起做。想想谁听得懂你的顾虑，也愿意给你回应。",
  },
  {
    voice: "sage",
    speed: 0.94,
    tint: "#bc9bf8",
    style: "沉着有气度，清晰从容",
    lens: "帮你理清几件大事的先后",
    ask: "如果这一年只能把一件大事做好，你最想选哪一件？",
    focus: "先定下最重要的方向。新机会来了，看看它会不会挤掉真正要紧的事。",
  },
  {
    voice: "verse",
    speed: 0.91,
    tint: "#58cda7",
    style: "沉静敏锐，措辞简洁",
    lens: "陪你分清已经知道的和还在猜的",
    ask: "你心里有没有一个猜想，一直想弄个明白？",
    focus: "有些答案藏在细节里。先把还没弄懂的地方问清，再决定要不要往下走。",
  },
  {
    voice: "coral",
    speed: 1.04,
    tint: "#e88b78",
    style: "明快洒脱，像同行的朋友",
    lens: "帮你看看还有哪条路可以走",
    ask: "想往外闯一闯，还是想把脚下这条路走得更自在？",
    focus: "想走得远，可以找个同行的人。先试着一起办件小事，看看步调合不合。",
  },
  {
    voice: "cedar",
    speed: 0.93,
    tint: "#e6d3a3",
    style: "温暖、懂得倾听的男长者，语调沉稳",
    lens: "陪你想清楚什么值得守住",
    ask: "你最想让哪件事有个好转？",
    focus: "把你习惯承担的事拿出来看看，哪些还值得继续？",
  },
  {
    voice: "ash",
    speed: 1.02,
    tint: "#86beef",
    style: "机灵亲切的中年朋友，语调轻快有笑意",
    lens: "帮你找一条可以先试试的新路",
    ask: "羊老兄说我点子多，我倒想先听听你的。你最想试着改变哪件事？",
    focus: "咱们换个角度，找个能试的小办法。",
  },
  {
    voice: "ballad",
    speed: 0.98,
    tint: "#efac73",
    style: "清亮利落，表达精准",
    lens: "帮你看清哪件事值得再打磨一下",
    ask: "最近哪件事，你明明花了心思，却总觉得还差一点？",
    focus: "先挑一个你最在意的标准，把这一点做好，其余的可以慢慢来。",
  },
  {
    voice: "alloy",
    speed: 0.95,
    tint: "#80c3c8",
    style: "诚恳亲切，像多年的老友",
    lens: "陪你分清该守的承诺和该放下的负担",
    ask: "有些事，跟熟人反而不容易说。你想先跟我聊哪一件？",
    focus: "答应别人的事，也要给自己留余地。想想有没有哪份责任可以重新商量。",
  },
  {
    voice: "marin",
    speed: 0.96,
    tint: "#efa5ab",
    style: "和气开朗，语气松弛",
    lens: "陪你看看怎么把力气用得更合心意",
    ask: "先喘口气。要是日子能过得轻松一点，你想从哪里开始？",
    focus: "手边已有的时间、人手和经验，换个搭配，也许就能少费些力气。",
  },
] as const;
export function greetingFor(n: Host) {
  return n === 7
    ? welcome.text
    : "我是" + hostName(n) + "。聊聊" + year + " 年吧。" + portraits[n].ask;
}
export const stay = "好，那就由我陪你看。你最想先聊哪一件事？";
export const discrepancy =
  "咦，按农历新年划分，你的生日和刚才说的生肖对不上。要不要再核对一下公历和农历？如果日期没错，我们就按生日继续。";
export function arrival(a: Host, b: Host) {
  if (a === 7 && b === 8)
    return "羊老兄，茶给你留着！我来陪这位朋友找找新路子。你想先聊哪件事？";
  if (a === 8 && b === 7)
    return "猴老弟把位子让给我了。来，咱们坐下来慢慢说。你心里最挂念的是什么？";
  return (
    "谢谢" +
    hostName(a) +
    "，我来接着聊。我是" +
    hostName(b) +
    "。" +
    portraits[b].ask
  );
}
export function invitationFor(a: Host, b: Host) {
  if (a === 7 && b === 8)
    return "哦，原来你属猴！猴老弟就在隔壁，刚才还说想找人聊聊。你想让我陪你慢慢看，还是请他来出出主意？";
  if (a === 8 && b === 7)
    return "原来你属羊！羊老兄刚泡好茶。要不请他过来坐坐？当然，咱俩也可以接着聊。";
  return (
    "原来你属" +
    signs[b] +
    "！" +
    hostName(b) +
    "也在，最擅长" +
    portraits[b].lens +
    "。咱们接着聊，还是请这位老朋友过来坐坐？"
  );
}
export function compare(a: Host, b: Host) {
  return (
    "我们参考的资料相同，关心的地方各有不同。我会" +
    portraits[a].lens +
    "，" +
    hostName(b) +
    "会" +
    portraits[b].lens +
    "。你想先听谁的？"
  );
}
export function normalized(s: string) {
  return s
    .normalize("NFKC")
    .replace(/\s/g, "")
    .replace(
      /[龍馬雞鷄豬屬]/g,
      (x) => "龙马鸡鸡猪属"["龍馬雞鷄豬屬".indexOf(x)],
    );
}
export function declared(raw: string): Host | undefined {
  const s = normalized(raw);
  const m =
    s.match(/(?:我(?:是|在)?|本人)(.)年(?:生|出生)/) ||
    s.match(
      /(?:^|[，。！？、,!?；;]|大师|你好|请问|其实)(?:我(?:自己|本人)?(?:是|今年)?属|我?的?生肖是?|本人(?:是)?属|属)(.)(?!毛|肉|奶|群)/,
    );
  if (!m) return;
  const n = signs.indexOf(m[1]);
  if (isHost(n)) return n;
}
export function declarationOnly(q: string) {
  return (
    /^(我|本人)?(是|的)?(生肖是?|属).子?(的)?[。！!呀啊吗？?]*$/.test(
      normalized(q),
    ) && declared(q) !== undefined
  );
}
