import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import * as webpush from "web-push";
import { calendar } from "./engines";
import { read, write } from "./store";
const publicKey = process.env.NEXT_PUBLIC_VAPID_KEY,
  privateKey = process.env.VAPID_PRIVATE_KEY,
  subject = process.env.VAPID_SUBJECT;
export const pushEnabled = !!(publicKey && privateKey && subject);
const subscription = z.object({
  endpoint: z
    .httpUrl()
    .max(2000)
    .refine((s) => {
      const u = new URL(s);
      return (
        u.protocol === "https:" &&
        !u.port &&
        !u.username &&
        !u.password &&
        [
          "fcm.googleapis.com",
          "updates.push.services.mozilla.com",
          "web.push.apple.com",
        ].includes(u.hostname)
      );
    }),
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{87}$/),
    auth: z.string().regex(/^[\w-]{22}$/),
  }),
});
const prefs = z.object({
  sub: subscription,
  hour: z.union([z.literal(7), z.literal(12), z.literal(20)]),
  type: z.number().int().min(0).max(5),
  quiet: z.boolean(),
});
type RecordRow = z.infer<typeof prefs> & { zone: string; last?: string };
type Rows = Record<string, RecordRow>;
const key = "push-subscriptions-v1";
export async function subscribe(id: string, input: unknown, zone: string) {
  const prev = await read<Rows>(key),
    rows = prev?.body || {};
  if (input === null) delete rows[id];
  else {
    if (!pushEnabled) throw Error();
    rows[id] = { ...prefs.parse(input), zone, last: rows[id]?.last };
  }
  await write(key, rows, prev?.revision || 0);
}
const messages = [
  "你的今日天命主题已经更新。",
  "留一点时间，记录今天的感受。",
  "本周成长主题已更新。",
  "新的生肖故事章节已经上线。",
  "可以回看上月的成长记录了。",
  "今天迎来新的节气。",
];
export async function deliver(releases: string[]) {
  if (!publicKey || !privateKey || !subject) return 0;
  const prev = await read<Rows>(key);
  if (!prev) return 0;
  const due: [string, RecordRow][] = [];
  for (const [id, row] of Object.entries(prev.body)) {
    const t = Temporal.Now.zonedDateTimeISO(row.zone),
      date = t.toPlainDate().toString();
    if (
      row.hour !== t.hour ||
      row.last === date ||
      (row.quiet && (t.hour >= 20 || t.hour < 8))
    )
      continue;
    if (
      ![
        true,
        true,
        t.dayOfWeek === 1,
        releases.includes(date),
        t.day === 1,
        !!calendar(date, 0).term,
      ][row.type]
    )
      continue;
    row.last = date;
    due.push([id, row]);
  }
  if (!due.length) return 0;
  await write(key, prev.body, prev.revision);
  let sent = 0;
  for (const [id, row] of due) {
    try {
      await webpush.sendNotification(row.sub, messages[row.type], {
        vapidDetails: { subject, publicKey, privateKey },
        TTL: 1800,
        timeout: 4500,
      });
      sent++;
    } catch (e) {
      if (
        e instanceof webpush.WebPushError &&
        [404, 410].includes(e.statusCode)
      )
        await subscribe(id, null, row.zone);
    }
  }
  return sent;
}
