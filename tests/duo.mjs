import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 950 },
    });
    page.setDefaultTimeout(7000);
    const errors = [],
      requests = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (r.url().endsWith("/api") && r.postDataJSON().op === "mentor")
        requests.push(r.postDataJSON().v);
    });
    const go = async (sign) =>
      page.goto("http://127.0.0.1:3000/?sign=" + sign, {
        waitUntil: "networkidle",
      });
    const click = async (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const say = async (x) => {
      await page.locator(".counsel form input").fill(x);
      await click("发送");
    };
    const shot = async (name) =>
      page.screenshot({
        path: "/tmp/" + name + width + ".jpg",
        fullPage: true,
      });
    const result = async (host, sign) => {
      await page.locator(".whySage summary").first().waitFor();
      assert.equal(
        await page.locator(".counsel h1").innerText(),
        host + "大师",
      );
      assert.ok(
        (await page.locator(".duoBar").innerText()).includes("属" + sign),
      );
    };
    await go("goat");
    await say("我属猴");
    await shot("offer");
    await click("你们看出来的会不一样吗？");
    await click("请猴大师来聊聊");
    await page.locator(".monkey canvas[data-ready]").waitFor();
    await shot("arrival");
    await click("事业与工作");
    await click("先按生肖聊");
    await result("猴", "猴");
    await click("听听羊大师怎么说");
    await result("羊", "猴");
    assert.equal(requests.at(-1).history[0].q, "事业与工作");
    await click("今日运势");
    assert.match(await page.locator(".signHero").innerText(), /属猴/);
    await click("返回羊大师");
    await go("goat");
    await say("我是属猴的，想问财运");
    await click("有缘遇见你，就让你看");
    await result("羊", "猴");
    await go("goat");
    await say("我1992年6月17日出生，想问事业");
    await say("上午九点半");
    await click("马来西亚");
    await click("女");
    await click("确认，看看我的2027年");
    await click("请猴大师来聊聊");
    await result("猴", "猴");
    await shot("monkey");
    await click("听听羊大师怎么说");
    await result("羊", "猴");
    assert.equal(requests.at(-1).birthSession.birth, "1992-06-17");
    assert.ok(!JSON.stringify(requests.at(-1).history).includes("1992"));
    await go("goat");
    await say("我属猴");
    await click("有缘遇见你，就让你看");
    await say("1992-02-03");
    await click("不知道出生时间");
    await click("马来西亚");
    await click("确认，看看我的2027年");
    await click("日期没错，按生日看");
    await result("羊", "羊");
    await go("monkey");
    await say("我属羊");
    await click("请羊大师来聊聊");
    await page.getByText("羊大师", { exact: true }).first().waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Duo passed", width);
  }
} finally {
  await browser.close();
}
