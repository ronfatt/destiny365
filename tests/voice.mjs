import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const url = process.env.TEST_URL || "http://127.0.0.1:3000";
// Local PCM fixture contains alternating speech-energy and silent segments.
const rate = 24000,
  len = rate * 3;
const wav = Buffer.alloc(44 + len * 2);
wav.write("RIFF");
wav.writeUInt32LE(wav.length - 8, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(len * 2, 40);
for (let i = 0; i < len; i++)
  if (i < rate || i > rate * 2)
    wav.writeInt16LE(Math.round(3900 * Math.sin(i * 0.07)), 44 + i * 2);
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  let calls = 0;
  await page.route("**/api", async (r) => {
    const res = await r.fetch();
    const payload = await res.json();
    await r.fulfill({
      response: res,
      json: { ...payload, voiceService: "ElevenLabs" },
    });
  });
  await page.route("**/api/voice", async (r) => {
    calls++;
    const body = r.request().postDataJSON();
    assert.equal(body.service, "ElevenLabs");
    assert(!body.history);
    await r.fulfill({ contentType: "audio/wav", body: wav });
  });
  await page.goto(url + "/?sign=goat", { waitUntil: "networkidle" });
  const canvas = page.locator(".sageFace");
  await page.locator('[data-ready="true"]').waitFor();
  assert.equal(calls, 0);
  const take = async (name) => {
    const [data, color] = await canvas.evaluate((c) => [
      c.toDataURL(),
      c.getContext("2d").getImageData(217, 269, 1, 1).data[0],
    ]);
    await writeFile(
      "/tmp/face-" + name + ".png",
      Buffer.from(data.split(",")[1], "base64"),
    );
    return color;
  };
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.screenshot({ path: "/tmp/voicePage.jpg" });
  const base = await take("base");
  await button("语音朗读");
  await page.locator(".speaking").waitFor();
  await page.waitForTimeout(350);
  const loud = await take("loud");
  await page.waitForTimeout(1050);
  const quiet = await take("quiet");
  console.log({ base, loud, quiet });
  assert(loud < base - 30 && Math.abs(quiet - base) < 8);
  await button("语音朗读");
  await page.waitForTimeout(350);
  assert.equal(await take("stop"), base);
  await button("我有心事");
  await page.waitForTimeout(800);
  await take("care");
  assert.equal(await canvas.getAttribute("data-mood"), "care");
  await button("换个话题");
  await page.getByLabel("想对羊大师说的话").fill("太好了，我终于成功了");
  await button("发送");
  await page.locator('[data-mood="bright"]').waitFor();
  await page.waitForTimeout(800);
  await take("bright");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "/tmp/voicePhone.jpg" });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.equal(calls, 1);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
