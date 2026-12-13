import { year } from "./guide";

export type Host = 7 | 8;
export const hostName = (n: Host) => (n === 8 ? "猴大师" : "羊大师");
export const other = (n: Host): Host => (n === 8 ? 7 : 8);
export const monkeyWelcome =
  "我是猴大师。羊老兄说我点子多，我倒想先听听你的。" +
  year +
  " 年，你最想试着改变哪件事？";
export const stay = "好，那就由我陪你看。你最想先聊哪一件事？";
export const discrepancy =
  "咦，按农历新年划分，你的生日和刚才说的生肖对不上。要不要再核对一下公历和农历？如果日期没错，我们就按生日继续。";
export const arrivals = {
  7: "猴老弟把位子让给我了。来，咱们坐下来慢慢说。你心里最挂念的是什么？",
  8: "羊老兄，茶给你留着！我来陪这位朋友找找新路子。你想先聊哪件事？",
};
export const invites = {
  7: "哦，原来你属猴！猴老弟就在隔壁，刚才还说想找人聊聊。你想让我陪你慢慢看，还是请他来出出主意？",
  8: "原来你属羊！羊老兄刚泡好茶。要不请他过来坐坐？当然，咱俩也可以接着聊。",
};
export const compare =
  "我们看的都是你的那份资料。羊大师会陪你想清楚，什么值得守住。猴大师喜欢找一条能先试试的新路。比如你想换工作，一位会问你舍不得什么，另一位会问你想先试哪件事。你想先听谁的？";
export function declared(raw: string): Host | undefined {
  const s = raw.normalize("NFKC").replace(/\s/g, "");
  const m =
    s.match(/(?:我(?:是|在)?|本人)(猴|羊)年(?:生|出生)/) ||
    s.match(
      /(?:^|[，。！？、,!?；;]|大师|你好|请问|其实)(?:我(?:自己|本人)?(?:是|今年)?[属屬]|我?的?生肖是?|本人(?:是)?[属屬]|[属屬])(猴|羊)(?!子|毛|肉|奶|群)/,
    );
  if (!m) return;
  return m[1] === "猴" ? 8 : 7;
}
