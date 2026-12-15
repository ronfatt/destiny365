import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 970 },
    });
    const errors = [],
      requests = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (r.url().endsWith("/api")) requests.push(r.postDataJSON());
    });
    page.setDefaultTimeout(6000);
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const reply = async (x) => {
      await page.getByLabel("回复羊大师").fill(x);
      await button("发送");
    };
    await page.goto("http://127.0.0.1:3000/?sign=goat", {
      waitUntil: "networkidle",
    });
    await button("事业与工作");
    await button("好，按我的生日看");
    await page.getByPlaceholder(/1991年6月17日/).waitFor();
    assert.equal(await page.getByText(/公历（阳历）|农历（阴历）/).count(), 0);
    await reply("1991年");
    await reply("2月29日");
    await page.locator(".birthTalk [role=alert]").waitFor();
    await reply("六月十七日");
    await button("我只记得时辰");
    await button("申时 15:00–16:59");
    await button("上一步");
    await button("上一步");
    await reply("下午三点半");
    await button("马来西亚");
    await button("女");
    await page.screenshot({
      path: "/tmp/review" + width + ".jpg",
      fullPage: true,
    });
    assert.equal(requests.filter((x) => x.op === "mentor").length, 0);
    await button("确认，看看我的2027年");
    await page.locator(".chartActive").waitFor();
    const turn = requests.find((x) => x.op === "mentor").v;
    assert.equal(turn.birthSession.birth, "1991-06-17");
    assert.equal(turn.birthSession.lunar, false);
    assert.equal(turn.birthSession.leap, false);
    assert.equal(turn.birthSession.time, "15:30");
    assert(turn.profileConsent);
    assert.equal(turn.history.length, 0);
    await page.screenshot({
      path: "/tmp/personal" + width + ".jpg",
      fullPage: true,
    });
    await button("记为行动并保存对话");
    assert(
      !(await page.evaluate(() =>
        JSON.stringify(localStorage).includes("1991-06-17"),
      )),
    );
    await button("清除并重新聊");
    await button("整体运程");
    await button("好，按我的生日看");
    await reply("农历1991年八月十五");
    await page.locator(".birthTalk [role=alert]").waitFor();
    await reply("1991-08-15");
    await button("不知道出生时间");
    await button("新加坡");
    await button("确认，看看我的2027年");
    await page.locator(".chartActive").waitFor();
    await page.locator(".whySage summary").first().click();
    await page.getByText(/时辰未知/).waitFor();
    assert(
      !(await page
        .locator(".whySage")
        .first()
        .innerText()
        .then((t) => t.includes("时干"))),
    );
    assert.deepEqual(errors, []);
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    console.log("Birth conversation passed", width);
    await page.close();
  }
} finally {
  await browser.close();
}
