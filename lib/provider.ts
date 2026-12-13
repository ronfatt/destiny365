import OpenAI from "openai";
import { read, write } from "./store";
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
export async function reserve(id: string, cfg: Provider) {
  const day = today(),
    month = day.slice(0, 7),
    key = "provider-limits-" + month;
  const row = await read<Requests>(key),
    r: Requests = row?.body || { daily: {}, monthly: {}, last: {} };
  if (
    (r.daily[day] || 0) >= cfg.daily ||
    (r.monthly[month] || 0) >= cfg.monthly ||
    Date.now() - (r.last[id] || 0) < 5000
  )
    throw Error();
  r.daily[day] = (r.daily[day] || 0) + 1;
  r.monthly[month] = (r.monthly[month] || 0) + 1;
  r.last[id] = Date.now();
  await write(key, r, row?.revision || 0);
}
