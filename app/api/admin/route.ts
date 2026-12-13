import { dailyStatus, generateDaily } from "../../../lib/daily";
export const maxDuration = 210;
import { createHash, timingSafeEqual } from "node:crypto";
import { edit, type Role } from "../../../lib/editor";
import { configure, settings, configured } from "../../../lib/provider";
import { today } from "../../../lib/engines";
import { remote } from "../../../lib/store";
const roles: Role[] = ["Super Admin", "Admin", "Editor", "Reviewer"];
const hash = (s: string) => createHash("sha256").update(s).digest();
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.slice(7) || "";
  const role = roles.find((r) => {
    const secret = process.env["D365_" + r.replace(" ", "_").toUpperCase()];
    return (
      secret &&
      secret.length >= 24 &&
      timingSafeEqual(hash(secret), hash(token))
    );
  });
  if (!role) return new Response(null, { status: 403 });
  try {
    const { op, v } = await req.json();
    const actor = role + "-" + hash(token).toString("hex").slice(0, 8),
      providerOp = op === "model" || op === "test";
    if (providerOp) {
      if (role !== "Super Admin") throw Error();
      await configure(actor, v, op === "test");
    }
    if (op === "upload") {
      if (
        !remote ||
        !["Super Admin", "Admin"].includes(role) ||
        !["mp4", "vtt"].includes(v)
      )
        throw Error();
      const path = "episodes/" + crypto.randomUUID() + "." + v;
      const bucket = remote.storage.from("drama");
      const url = bucket.getPublicUrl(path).data.publicUrl;
      if (new URL(url).origin !== process.env.MEDIA_ORIGIN) throw Error();
      const { data, error } = await bucket.createSignedUploadUrl(path);
      if (error) throw Error();
      await edit(role, actor, "upload", path);
      return Response.json(
        { path, token: data.token, url },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (op === "daily") {
      if (role !== "Super Admin" && role !== "Admin")
        return new Response(null, { status: 403 });
      await generateDaily(today(), actor);
    }
    const body = await edit(
      role,
      actor,
      providerOp || op === "daily" ? "load" : op,
      v,
    );
    const provider = (await settings()).body;
    return Response.json(
      {
        body,
        role,
        date: today(),
        daily: await dailyStatus(today()),
        database: remote ? "Supabase" : "SQLite",
        settings: role === "Super Admin" ? provider : null,
        provider: configured(provider.current) ? "OpenAI" : "未启用",
      },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  } catch {
    return new Response(null, { status: 400 });
  }
}
