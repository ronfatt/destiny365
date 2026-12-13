import {
  discrepancy,
  stay,
  invitationFor,
  arrival,
  hosts,
  compare,
  greetingFor,
} from "./duo";
import { ask, invitation } from "./birth-talk";
import { welcome, paths, roles, correction } from "./guide";

export const corrected =
  "好，谢谢你提醒我。刚才那句先放下。哪一点跟你的实际情况不一样？我想听你自己说。";
export const farewells = [
  "谢谢你愿意把这段时间留给自己。今天聊到这里就好。还有没想明白的事，也可以留给明天。",
  "谢谢你愿意和我聊这些。我们把这一小步留在这里。等你想说说后来的事，我很愿意听。",
];
export const fixedLines = new Set([
  welcome.text,
  ...hosts.map(greetingFor),
  stay,
  discrepancy,
  ...hosts.flatMap((a) =>
    hosts.flatMap((b) => [invitationFor(a, b), arrival(a, b), compare(a, b)]),
  ),
  ...Object.values(ask),
  ...Object.values(invitation),
  corrected,
  ...farewells,
  ...paths.map((p) => p[1]),
  ...Object.values(roles).map((r) => r[0]),
]);
export type Mood = "calm" | "care" | "bright" | "curious" | "thoughtful";
export function feeling(text: string, q = ""): Mood {
  if (
    /难受|撑不|好累|很累|心事|心累|低落|没被|委屈|不开心|辛苦|压力|分开|放不下|难熬|失落|没用|伤害|失败|焦虑|想哭|安全|抱抱|难过|睡不着|害怕/.test(
      q + " " + text,
    ) ||
    q === correction
  )
    return "care";
  if (
    /我做到了|成功了|太好了|有收获|有点收获|好消息|开心|终于|太棒|进步|鼓励|做得好|恭喜|做到了|值得高兴/.test(
      q + " " + text,
    )
  )
    return "bright";
  if (/拆小|成本|利润|经营|计划|账单|预算|营业额|思路/.test(q + " " + text))
    return "thoughtful";
  if (text === welcome.text) return "calm";
  return /[？?]/.test(text) ? "curious" : "calm";
}
export type VoiceService = "ElevenLabs" | "OpenAI" | "device";
