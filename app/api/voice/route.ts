import { isHost } from "../../../lib/duo";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { configured, settings } from "../../../lib/provider";
import {
  budget,
  permitted,
  synthesize,
  voiceService,
} from "../../../lib/voice";
import { fixedLines } from "../../../lib/performance";
export const maxDuration = 35;
const clips = new Map<string, ArrayBuffer>();
const payload = z.object({
  host: z.number().int().min(0).max(11).optional(),
  monkey: z.boolean().default(false),
  text: z.string().min(1).max(480),
  ticket: z.string().max(100).optional(),
  service: z.enum(["OpenAI", "ElevenLabs"]),
  mood: z.enum(["calm", "care", "bright", "curious", "thoughtful"]),
});
export async function POST(req: Request) {
  const token = (await cookies()).get("d365")?.value;
  if (
    !token ||
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const raw = await req.text();
  const data =
    raw.length <= 4000 &&
    payload.safeParse(
      await Promise.resolve()
        .then(() => JSON.parse(raw))
        .catch(() => null),
    );
  if (!data || !data.success) return new Response(null, { status: 400 });
  const { text, mood, ticket, service, monkey } = data.data;
  const host = isHost(data.data.host) ? data.data.host : monkey ? 8 : 7;
  if (!permitted(text, ticket)) return new Response(null, { status: 403 });
  try {
    if (voiceService(configured((await settings()).body.current)) !== service)
      return new Response(null, { status: 409 });
    const key = service + String(host) + mood + text;
    let bytes = fixedLines.has(text) ? clips.get(key) : undefined;
    if (!bytes) {
      if (
        !(await budget(
          createHash("sha256").update(token).digest("hex"),
          text.length,
        ))
      )
        return new Response(null, { status: 429 });
      bytes = await synthesize(text, mood, service, host);
      if (fixedLines.has(text)) {
        if (clips.size >= 18) clips.delete(clips.keys().next().value!);
        clips.set(key, bytes);
      }
    }
    return new Response(bytes, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
