import Home from "./home";
import { catalog, published } from "../lib/editor";
import { today, calendar } from "../lib/engines";
export const dynamic = "force-dynamic";
export default async function Page() {
  const day = today();
  const config = await catalog().catch(() => null);
  return (
    <Home first={config ? published(config.body, day, 7) : calendar(day, 7)} />
  );
}
