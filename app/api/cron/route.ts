import { deliver } from "../../../lib/reminders";
import { edit } from "../../../lib/editor";
export async function GET(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 403 });
  await edit("Admin", "cron", "generate", 7);
  const db = await edit("Admin", "cron", "tick", null);
  const sent = await deliver(Object.values(db.media).map((m) => m.release));
  return Response.json({ ok: true, sent });
}
