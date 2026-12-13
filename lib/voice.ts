import { type Host, portraits } from "./duo";
import { animals } from "./content";
import { createHmac, timingSafeEqual } from "node:crypto";
import { fixedLines, type Mood, type VoiceService } from "./performance";
import { read, write } from "./store";
import { today } from "./engines";

export function voiceService(active: boolean): VoiceService {
  if (
    process.env.ELEVENLABS_API_KEY &&
    /^[a-z0-9_-]{6,80}$/i.test(process.env.ELEVENLABS_VOICE_ID || "")
  )
    return "ElevenLabs";
  return active && process.env.OPENAI_API_KEY ? "OpenAI" : "device";
}
// Bind synthesis to server-issued lines. Clients cannot use this endpoint to
// synthesize arbitrary text on the project's provider accounts.
function sign(text: string, deadline: number) {
  const secret =
    process.env.VOICE_SIGNING_SECRET ||
    process.env.ELEVENLABS_API_KEY ||
    process.env.OPENAI_API_KEY;
  if (!secret) return "";
  return createHmac("sha256", secret)
    .update("goat-speech-v1/" + deadline + "/" + text)
    .digest("hex");
}
export function permit(text: string) {
  const until = Date.now() + 24 * 3600000;
  return until + "." + sign(text, until);
}
export function permitted(text: string, ticket = "") {
  if (fixedLines.has(text)) return true;
  const [until, digest] = ticket.split(".");
  if (
    !Number.isSafeInteger(+until) ||
    Number(until) < Date.now() ||
    !digest ||
    !/^[a-f0-9]{64}$/.test(digest)
  )
    return false;
  const expected = sign(text, +until);
  return (
    !!expected && timingSafeEqual(Buffer.from(expected), Buffer.from(digest))
  );
}
export async function budget(id: string, n: number) {
  const key = "goat-speech-" + today();
  for (let i = 0; i < 4; i++) {
    const row = await read<{
      total: number;
      users: Record<string, { at: number; count: number }>;
    }>(key);
    const usage = row?.body || { total: 0, users: {} };
    const user = usage.users[id] || { at: 0, count: 0 };
    if (
      Date.now() - user.at < 1000 ||
      user.count >= 24 ||
      usage.total + n > Number(process.env.VOICE_DAILY_CHARACTERS || 20000)
    )
      return false;
    usage.users[id] = { count: user.count + 1, at: Date.now() };
    usage.total += n;
    try {
      await write(key, usage, row?.revision || 0);
      return true;
    } catch {}
  }
  return false;
}
const direction: Record<Mood, string> = {
  calm: "温和地打招呼，嘴角有一点笑意，最后留出让对方接话的空间。",
  care: "对方很累，声量放轻，耐心、平稳，像是安静地坐在身边。不要故作悲伤。",
  bright: "声音明亮一点，带着欣慰的笑意，真诚地为对方感到高兴，别夸张。",
  curious: "带着真诚好奇，问句末尾微微抬高，问完停一停，让对方慢慢说。",
  thoughtful: "像在一起想办法，稳重而不说教，关键的几个字略放慢。",
};
export async function synthesize(
  text: string,
  mood: Mood,
  service: Exclude<VoiceService, "device">,
  host: Host = 7,
) {
  const input = text
    .replace(
      /(\d{4})\s*年/g,
      (_, s: string) =>
        Array.from(s, (d) => "零一二三四五六七八九"[+d]).join("") + "年",
    )
    .replace(/[·✦]/g, "，")
    .replace(/\n+/g, "\n");
  const eleven = service === "ElevenLabs";
  const animal = animals[host].toUpperCase();
  const selected = process.env["ELEVENLABS_" + animal + "_VOICE_ID"];
  const id =
    selected && /^[a-z0-9_-]{6,80}$/i.test(selected)
      ? selected
      : process.env.ELEVENLABS_VOICE_ID;
  const url = eleven
    ? "https://api.elevenlabs.io/v1/text-to-speech/" +
      id +
      "?output_format=mp3_44100_128"
    : "https://api.openai.com/v1/audio/speech";
  const speed =
    mood === "care"
      ? 0.87
      : portraits[host].speed + (mood === "bright" ? 0.04 : 0);
  const body = eleven
    ? {
        text: input,
        model_id: process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2",
        voice_settings: {
          stability: mood === "bright" ? 0.42 : 0.56,
          similarity_boost: 0.8,
          speed,
        },
      }
    : {
        input,
        model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
        voice:
          process.env["OPENAI_" + animal + "_VOICE"] ||
          (host === 7 ? process.env.OPENAI_TTS_VOICE : undefined) ||
          portraits[host].voice,
        speed,
        response_format: "mp3",
        instructions:
          "用自然的中文普通话说原文，不加词句。" +
          portraits[host].style +
          "。像面对面的老朋友，自然呼吸，不要播音腔。" +
          direction[mood],
      };
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "audio/mpeg",
  };
  if (eleven) headers["xi-api-key"] = process.env.ELEVENLABS_API_KEY!;
  else headers.Authorization = "Bearer " + process.env.OPENAI_API_KEY;
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(26000),
  });
  if (
    !response.ok ||
    !response.headers
      .get("content-type")
      ?.match(/^(audio\/|application\/octet-stream)/)
  )
    throw Error("voice unavailable");
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength < 512 || bytes.byteLength > 4_000_000)
    throw Error("invalid audio");
  return bytes;
}
