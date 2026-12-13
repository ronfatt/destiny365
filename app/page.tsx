import { after } from "next/server";
import { bootstrapDaily, eligible } from "../lib/daily";
export const maxDuration = 210;
import Home from "./home";
import { catalog, published } from "../lib/editor";
import { today, calendar } from "../lib/engines";
import { animals } from "../lib/content";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ sign?: string }>;
}) {
  const date = today(),
    config = await catalog().catch(() => null);
  // Serve the existing reading immediately on a new installation. The initial
  // warm-up is fixed to the platform date, never to a request parameter.
  if (
    config &&
    process.env.VERCEL_ENV === "production" &&
    process.env.OPENAI_API_KEY &&
    animals.some((_, i) => {
      const e = config.body.entries[date + "-" + i];
      return eligible(e);
    })
  ) {
    after(async () => {
      await bootstrapDaily(date);
    });
  }
  const awaited = (await searchParams).sign;
  const selected = animals.findIndex(
    (x) => x.toLowerCase() === (awaited || ""),
  );
  return (
    <Home
      initial={selected}
      first={animals.map((_, i) =>
        config ? published(config.body, date, i) : calendar(date, i),
      )}
    />
  );
}
