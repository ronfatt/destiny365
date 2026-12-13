import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { read, write } from "./store";
import { calendar, today } from "./engines";
import { risky } from "./oracle";
import { signs } from "./content";
export type Role = "Super Admin" | "Admin" | "Editor" | "Reviewer";
export type Entry = {
  auto?: boolean;
  ai?: {
    areas?: import("./outlook").Areas;
    body: string;
    model: string;
    version: string;
  };
  theme: string;
  action: string;
  status: "draft" | "review" | "scheduled" | "published" | "archived";
};
export type Catalog = {
  prices: number[];
  entries: Record<string, Entry>;
  audit: {
    time: string;
    actor: string;
    key: string;
    before: unknown;
    after: unknown;
  }[];
  media: Record<
    string,
    {
      url: string;
      title: string;
      description: string;
      release: string;
      caption: string;
    }
  >;
};
export const catalogKey = "public-catalog-v1";
const key = catalogKey;
export async function catalog() {
  return (
    (await read<Catalog>(key)) || {
      revision: 0,
      body: {
        prices: [9.9, 29.9, 88],
        entries: {},
        audit: [],
        media: {},
      } as Catalog,
    }
  );
}
export function published(db: Catalog, date: string, sign: number) {
  const day = calendar(date, sign),
    entry = db.entries[date + "-" + sign];
  return entry?.status === "published"
    ? {
        ...day,
        theme: entry.theme,
        action: entry.action,
        edited: true,
        article: entry.ai?.body,
        areas: entry.ai?.areas,
      }
    : { ...day, edited: false };
}
const safe = z
  .string()
  .trim()
  .min(1)
  .max(220)
  .refine((s) => !risky.test(s));
const video = z
  .httpUrl()
  .refine(
    (s) =>
      s.startsWith("https://") &&
      new URL(s).origin === process.env.MEDIA_ORIGIN,
  );
export async function edit(
  role: Role,
  actor: string,
  op: string,
  val: unknown,
) {
  const { body, revision } = await catalog();
  const original = body.audit.length;
  const audit = (key: string, before: unknown, after: unknown) =>
    body.audit.unshift({
      time: new Date().toISOString(),
      actor,
      key,
      before: before ?? null,
      after,
    });
  const elevated = role === "Admin" || role === "Super Admin";
  if (op === "load") return body;
  if (op === "upload" && elevated) {
    audit("media-upload", null, z.string().parse(val));
  } else if (op === "prices" && elevated) {
    const prices = z
      .array(z.number().positive().max(9999))
      .length(3)
      .parse(val);
    audit("prices", body.prices, prices);
    body.prices = prices;
  } else if (op === "media" && elevated) {
    const { episode, ...episodeData } = z
      .object({
        episode: z.number().int().min(1).max(52),
        url: video,
        title: safe,
        description: safe,
        release: z.iso.date(),
        caption: z.union([z.literal(""), video]),
      })
      .parse(val);
    audit("episode-" + episode, body.media[episode], episodeData);
    body.media[episode] = episodeData;
  } else if (op === "generate" && role !== "Reviewer") {
    const days = z.union([z.literal(7), z.literal(30)]).parse(val);
    for (let n = 0; n < days; n++) {
      const date = Temporal.PlainDate.from(today()).add({ days: n }).toString();
      for (let i = 0; i < signs.length; i++) {
        const k = date + "-" + i;
        if (body.entries[k]) continue;
        const { theme, action } = calendar(date, i);
        body.entries[k] = { theme, action, status: "draft", auto: true };
        audit(k, null, body.entries[k]);
      }
    }
  } else if (op === "tick" && elevated) {
    for (const [k, v] of Object.entries(body.entries))
      if (v.status === "scheduled" && k.slice(0, 10) <= today()) {
        const next = { ...v, status: "published" as const };
        audit(k, v, next);
        body.entries[k] = next;
      }
  } else if (op === "change") {
    const { date, sign, theme, action, status, article } = z
      .object({
        date: z.iso.date(),
        sign: z.number().int().min(0).max(11),
        theme: safe,
        article: z.union([z.literal(""), safe]).optional(),
        action: safe,
        status: z.enum([
          "draft",
          "review",
          "published",
          "scheduled",
          "archived",
        ]),
      })
      .parse(val);
    const k = date + "-" + sign,
      old = body.entries[k];
    if (status === "draft" || status === "review") {
      if (role === "Reviewer") throw Error();
    } else if (
      role === "Editor" ||
      !old ||
      old.theme !== theme ||
      old.action !== action ||
      (status !== "archived" && old.status !== "review") ||
      (status === "published" && date > today())
    )
      throw Error();
    if (article && !old?.ai) throw Error();
    body.entries[k] = {
      theme,
      action,
      status,
      ...(old?.ai && article ? { ai: { ...old.ai, body: article } } : {}),
    };
    audit(k, old, body.entries[k]);
  } else throw Error();
  if (body.audit.length !== original) await write(key, body, revision);
  return body;
}
