import { Temporal } from "@js-temporal/polyfill";
import { deliver } from "../../../lib/reminders";
import { edit } from "../../../lib/editor";
import { zone } from "../../../lib/engines";
import { generateDaily } from "../../../lib/daily";
export const maxDuration = 240;
export async function GET(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 403 });
  await edit("Admin", "cron", "generate", 7);
  const db = await edit("Admin", "cron", "tick", null);
  const now = Temporal.Now.zonedDateTimeISO(zone);
  const date = now
    .toPlainDate()
    .add({ days: now.hour >= 20 ? 1 : 0 })
    .toString();
  const result = await generateDaily(date, "cron");
  const sent = await deliver(Object.values(db.media).map((m) => m.release));
  return Response.json({ ok: true, date, ...result, sent });
}
