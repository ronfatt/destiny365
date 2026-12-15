import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const errors = [];
try {
  for (const width of [390, 320, 430, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: {
        width,
        height: width === 320 ? 568 : width < 700 ? 844 : 950,
      },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(8000);
    page.on("pageerror", (err) => errors.push(err.message));
    const click = async (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const shot = async (id) => {
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,.bar,.animal div,.sanNav,.voiceLabel,.counsel header,.counsel,.calendar,article,dialog,.replies button,.chooseTitle,.signHero,.settings,.dateLabel,.analysis,nav",
          ),
        ]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.className || e.tagName, e.scrollWidth, e.clientWidth]),
      );
      if (overflow.length) errors.push([width, id, overflow]);
      if ([390, 320, 1024].includes(width))
        await page.screenshot({
          path: "/tmp/read" + width + id + ".jpg",
          fullPage: true,
        });
    };
    const font = async (selector) =>
      page
        .locator(selector)
        .first()
        .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
    await shot("home");
    await click("大字模式");
    await shot("largehome");
    await click("查看属羊的分析");
    await shot("master");
    const big = await font(".masterWords");
    await click("大字模式");
    await shot("standard");
    const normal = await font(".masterWords");
    assert(big > normal && normal >= 20);
    await click("大字模式");
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await font(".masterWords"), big);
    await click("事业与工作");
    await click("好，按我的生日看");
    await shot("birth");
    await click("今日运势");
    await shot("daily");
    await click("运势日历");
    await page.locator("dialog .calendar").waitFor();
    await shot("calendar");
    console.log(width, normal, big);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
