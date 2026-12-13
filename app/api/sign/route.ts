import { Solar } from "lunar-typescript";
import { z } from "zod";
import { signs } from "../../../lib/content";
import { today } from "../../../lib/engines";
export async function POST(req: Request) {
  try {
    const birth = z.iso.date().parse((await req.json()).birth);
    if (birth < "1901-01-01" || birth > today()) throw Error();
    const [y, m, d] = birth.split("-").map(Number);
    return Response.json(
      {
        sign: signs.indexOf(
          Solar.fromYmd(y, m, d).getLunar().getYearShengXiao(),
        ),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ error: "请检查出生日期" }, { status: 400 });
  }
}
