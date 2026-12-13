import OpenAI from "openai";
import { remote, read, write } from "./store";
import { z } from "zod";
import { today } from "./engines";
const config = z.object({
  model: z.string().regex(/^[a-zA-Z0-9._:-]{1,120}$/),
  active: z.boolean(),
  daily: z.number().int().positive(),
  monthly: z.number().int().positive(),
  maxOutput: z.number().int().min(600).max(6000),
});
export type Provider = z.infer<typeof config>;
const key = "provider-v1";
type Settings = {
  current: Provider;
  audit: { actor: string; at: string; previous: Provider; next: Provider }[];
};
type Requests = {
  daily: Record<string, number>;
  monthly: Record<string, number>;
  last: Record<string, number>;
};
export async function settings() {
  const row = await read<Settings>(key);
  return (
    row || {
      revision: 0,
      body: {
        current: {
          active: !!process.env.OPENAI_MODEL,
          model: process.env.OPENAI_MODEL || "",
          daily: 50,
          monthly: 500,
          maxOutput: 1600,
        },
        audit: [],
      } as Settings,
    }
  );
}
export const configured = (cfg: Provider) =>
  !!(process.env.OPENAI_API_KEY && cfg.active && cfg.model);
export async function configure(actor: string, input: unknown, test = false) {
  const value = config.parse(input),
    row = await settings();
  if (value.active || test) {
    const client = new OpenAI({
      baseURL: "https://api.openai.com/v1",
      timeout: 8000,
      maxRetries: 0,
    });
    await client.models.retrieve(value.model);
  }
  row.body.audit.unshift({
    actor,
    at: new Date().toISOString(),
    previous: row.body.current,
    next: test ? row.body.current : value,
  });
  if (!test) row.body.current = value;
  await write(key, row.body, row.revision);
}
export class LimitError extends Error {}
// A daily batch has a unique server-issued attempt ID and its own generation
// lease. The five-second per-user throttle is only for interactive messages.
export async function reserve(id: string, cfg: Provider, batch = false) {
  if (remote) {
    const { data, error } = await remote.rpc("reserve_openai_request", {
      request_key: id,
      daily_limit: cfg.daily,
      monthly_limit: cfg.monthly,
      batch,
    });
    if (error) throw Error("quota storage");
    if (data === "ok") return;
    const reasons: Record<string, string> = {
      daily: "今日请求额度已用完",
      monthly: "本月请求额度已用完",
      duplicate: "该批次已预留额度",
      throttle: "请求过于频繁",
    };
    throw new LimitError(reasons[data] || "配额检查失败");
  }
  const day = today(),
    month = day.slice(0, 7),
    key = "provider-limits-" + month;
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await read<Requests>(key);
    const r: Requests = row?.body || { daily: {}, monthly: {}, last: {} };
    if ((r.daily[day] || 0) >= cfg.daily)
      throw new LimitError("今日请求额度已用完");
    if ((r.monthly[month] || 0) >= cfg.monthly)
      throw new LimitError("本月请求额度已用完");
    if (
      batch ? r.last[id] !== undefined : Date.now() - (r.last[id] || 0) < 5000
    )
      throw new LimitError(batch ? "该批次已预留额度" : "请求过于频繁");
    r.daily[day] = (r.daily[day] || 0) + 1;
    r.monthly[month] = (r.monthly[month] || 0) + 1;
    r.last[id] = Date.now();
    try {
      await write(key, r, row?.revision || 0);
      return;
    } catch {
      if (attempt === 3) throw new Error("请求额度存储失败");
      await new Promise((resolve) => setTimeout(resolve, 100 * 2 ** attempt));
    }
  }
}
