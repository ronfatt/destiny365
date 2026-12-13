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
