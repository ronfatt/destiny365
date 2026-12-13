import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const errors = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 1000 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5500);
    page.on("pageerror", (e) => errors.push(e.message));
    const click = async (name) =>
      ((await page.locator("dialog").isVisible())
        ? page.locator("dialog")
        : page
      )
        .getByRole("button", { name, exact: true })
        .first()
        .click();
    const inspect = async () => {
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      assert.doesNotMatch(
        await page.locator("main:visible").innerText(),
        /五大命理|五维|紫微|命宫|八字|数术|排盘/,
      );
    };
    await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000", {
      waitUntil: "networkidle",
    });
    await page.screenshot({
      path: "/tmp/new" + width + ".jpg",
      fullPage: true,
    });
    await inspect();
    const titles = new Set();
    for (const sign of "鼠牛虎兔龙蛇马羊猴鸡狗猪") {
      await click("查看属" + sign + "的分析");
      await page
        .getByRole("heading", { name: sign + "大师", exact: true })
        .waitFor();
      await click("今日运势");
      await page
        .getByText("属" + sign + " · ", { exact: false })
        .first()
        .waitFor();
      await inspect();
      titles.add(await page.locator(".signHero h1").innerText());
      assert.equal(await page.locator(".advice>div").count(), 4);
      assert.deepEqual(await page.locator(".advice h3").allTextContents(), [
        "事业",
        "财运",
        "感情",
        "健康",
      ]);
      assert.match(await page.locator(".signHero").innerText(), /整体运势/);
      if (sign === "羊") {
        await page.screenshot({
          path: "/tmp/detail" + width + ".jpg",
          fullPage: true,
        });
        await click("选为今日行动");
        await click("我做到了");
        await click("看近七天");
        await page
          .locator("dialog")
          .getByText(/完成了 1 件事/)
          .waitFor();
        await click("关闭");
        await click("收藏");
        await page.getByRole("button", { name: "已收藏" }).waitFor();
        await click("设为我的生肖");
        await page.getByText("我的生肖 · 制作分享卡").waitFor();
      }
      await click("全部生肖");
    }
    assert.equal(titles.size, 12);
    await click("我的收藏");
    await page.locator("dialog").getByText("羊 · 觉醒者").click();
    await page.reload({ waitUntil: "networkidle" });
    await click("今日运势");
    assert.match(await page.locator(".signHero").innerText(), /属羊/);
    await click("全部生肖");
    await click("查生肖");
    await page.locator("dialog input[type=date]").fill("2024-02-09");
    await click("查看我的生肖分析");
    await page.getByRole("heading", { name: "兔大师", exact: true }).waitFor();
    await click("今日运势");
    await page.locator(".signHero").getByText(/属兔/).waitFor();
    await click("运势日历");
    await page.locator("dialog .calendar button").first().waitFor();
    assert.equal(await page.locator("dialog select").inputValue(), "3");
    assert.equal(
      await page.locator("dialog .panel > h3").innerText(),
      await page.locator(".signHero h1").innerText(),
    );
    await click("关闭");
    await click("我的");
    await page
      .locator("dialog")
      .getByText(/羊 · 觉醒者/)
      .waitFor();
    await click("关闭");
    await page.close();
    console.log("Passed", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
