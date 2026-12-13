import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width > 500 ? 1000 : 844 },
    });
    page.on("pageerror", (e) => console.error(e));
    page.setDefaultTimeout(6000);
    await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000", {
      waitUntil: "networkidle",
    });
    await page.screenshot({ path: "/tmp/home" + width + ".jpg" });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    const click = async (name) =>
      ((await page.locator("dialog").isVisible())
        ? page.locator("dialog")
        : page
      )
        .getByRole("button", { name, exact: true })
        .first()
        .click();
    await click("以游客身份体验");
    await page.locator("dialog .choices button").nth(7).click();
    await click("以羊的身份查看今日指引");
    await page.locator("dialog").getByText("今日五维提示").waitFor();
    await click("今日塔罗");
    await click("选牌1");
    await page.locator("dialog .panel h2").waitFor();
    const card = await page.locator("dialog .panel h2").textContent();
    await page.reload({ waitUntil: "networkidle" });
    await click("进入我的旅程");
    await click("今日塔罗");
    assert.equal(await page.locator("dialog .panel h2").textContent(), card);
    await click("返回我的旅程");
    await click("编辑档案");
    await page.locator("dialog input").first().fill("测试");
    await click("继续");
    await click("继续");
    await page.locator("input[type=date]").fill("2000-02-29");
    await click("继续");
    await page.locator("input[type=time]").fill("10:00");
    await click("继续");
    await click("继续");
    await click("女");
    await click("继续");
    await click("继续");
    await click("揭晓我的守护者");
    await page
      .locator("dialog")
      .getByRole("button", { name: "进入我的旅程", exact: true })
      .click();
    await click("个人报告");
    await page.locator("dialog").getByText("紫微斗数 · iztro 默认派").waitFor();
    console.log(width, "OK", card);
    await page.close();
  }
} finally {
  await browser.close();
}
