import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 930 },
    });
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.goto(
      (process.env.TEST_URL || "http://127.0.0.1:3000") + "/?sign=goat",
      { waitUntil: "networkidle" },
    );
    await page.screenshot({
      path: "/tmp/sage" + width + ".jpg",
      fullPage: true,
    });
    await page.getByLabel("想对羊大师说的话").fill("这次修车让我很担心存钱");
    await button("发送");
    await page.locator(".whySage summary").first().click();
    await page.getByText(/太阴化禄/).waitFor();
    assert.match(await page.locator(".masterWords").innerText(), /财运/);
    await button("换个话题");
    await button("事业与工作");
    await button("先按生肖聊");
    await button("我自己做生意");
    await button("生意越来越难做");
    await button("营业额还行，利润越来越薄");
    await page.locator(".takeaway").waitFor();
    await page.screenshot({
      path: "/tmp/turn" + width + ".jpg",
      fullPage: true,
    });
    assert.match(await page.locator(".masterWords").innerText(), /利润/);
    await button("记为行动并保存对话");
    await button("我做到了");
    await button("帮我做个七天计划");
    await page.getByText(/第七天/).waitFor();
    await button("不太像，我想补充");
    await page.getByLabel("想对羊大师说的话").fill("我其实很累，只想听点鼓励");
    await button("发送");
    await page.getByText(/撑了这么久/).waitFor();
    await button("今天先聊到这里");
    await button("保存这次对话到本机");
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("button.memory").click();
    await page.getByText(/撑了这么久/).waitFor();
    await button("对话记录");
    await button("删除本机记录");
    await button("返回对话");
    await button("换个话题");
    await button("爱情与婚姻");
    await button("先按生肖聊");
    await button("有喜欢的人");
    await page.locator(".takeaway").waitFor();
    assert.match(await page.locator(".masterWords").innerText(), /关系/);
    await button("今日运势");
    await button("返回羊大师");
    await button("全部生肖");
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Master passed", width);
  }
} finally {
  await browser.close();
}
