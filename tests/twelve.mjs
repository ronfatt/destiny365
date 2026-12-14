import assert from "node:assert/strict";
import { chromium } from "playwright";
const url = "http://127.0.0.1:3000";
const signs = "鼠牛虎兔龙蛇马羊猴鸡狗猪",
  paths =
    "rat ox tiger rabbit dragon snake horse goat monkey rooster dog pig".split(
      " ",
    );
async function ask(vars) {
  const r = await fetch(url + "/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      op: "mentor",
      v: { consent: false, q: "事业与工作", history: [], ...vars },
    }),
  });
  assert.equal(r.status, 200);
  return r.json();
}
for (const [i, sign] of [...signs].entries()) {
  const next = (i + 1) % 12;
  const birthSession = {
    birth: 1984 + i + "-06-17",
    time: "15:30",
    sex: "女",
    approximate: false,
    tz: "Asia/Kuala_Lumpur",
    lunar: false,
    leap: false,
  };
  const args = { profileConsent: true, birthSession };
  const a = await ask({ host: next, offerSwitch: true, ...args });
  assert.equal(a.handoff, i);
  const b = await ask({ host: i, ...args }),
    c = await ask({ host: next, ...args });
  assert.equal(b.turn.basis.sign, sign);
  assert.equal(b.turn.host, i);
  assert.deepEqual(c.turn.basis, b.turn.basis);
  assert.equal(
    (await ask({ host: next, q: "我是属" + sign + "的，想问工作" })).turn.basis
      .sign,
    sign,
  );
}
console.log(
  "12 declarations, birth dates, invitations and chart comparisons passed",
);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const errors = [];
  for (let k = 0; k < 12; k += 3)
    await Promise.all(
      [0, 1, 2].map(async (j) => {
        const i = k + j;
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        page.on("pageerror", (e) => errors.push(e.message));
        page.setDefaultTimeout(10000);
        const click = (name) =>
          page.getByRole("button", { name, exact: true }).first().click();
        await page.goto(url + "/?sign=" + paths[i], {
          waitUntil: "networkidle",
        });
        await page.locator(".sageFace[data-ready]").waitFor();
        assert.equal(
          await page.locator("h1").first().innerText(),
          signs[i] + "大师",
        );
        for (const [width, height] of [
          [320, 568],
          [390, 844],
          [1440, 900],
        ]) {
          await page.setViewportSize({ width, height });
          const metrics = await page.locator(".sage").evaluate((node) => {
            const r = node.getBoundingClientRect(),
              panel = document
                .querySelector(".counsel")
                .getBoundingClientRect();
            return {
              image: getComputedStyle(node).backgroundImage,
              ratio: r.width / r.height,
              broochVisible:
                r.top + 0.79 * r.height <
                Math.min(
                  innerHeight,
                  panel.left > r.x + r.width * 0.7 ? innerHeight : panel.top,
                ),
            };
          });
          assert.ok(
            metrics.image.includes(
              i === 7 ? "/master.webp" : "/masters/" + i + ".webp",
            ),
          );
          assert.ok(
            Math.abs(metrics.ratio - 0.8) < 0.02 && metrics.broochVisible,
            JSON.stringify({ i, width, metrics }),
          );
          await page.screenshot({
            path: "/tmp/portrait-" + width + "-" + i + ".jpg",
          });
        }
        await page.setViewportSize({ width: 390, height: 844 });
        const next = (i + 1) % 12;
        await page
          .locator(".counsel form input")
          .fill("我属" + signs[next] + "，想看工作");
        await click("发送");
        await click("请" + signs[next] + "大师来聊聊");
        await page.locator(".duoBar").waitFor();
        assert.ok(
          (await page.locator(".duoBar").innerText()).includes(
            "属" + signs[next],
          ),
        );
        assert.equal(
          await page.locator("h1").first().innerText(),
          signs[next] + "大师",
        );
        await click("其他大师");
        assert.equal(await page.locator(".hostPicker button").count(), 11);
        if (i === 0) {
          await click("龙大师");
          await page.locator(".duoBar").waitFor();
          assert.match(await page.locator(".duoBar").innerText(), /属牛/);
          assert.equal(await page.locator("h1").first().innerText(), "龙大师");
        }
        await page.close();
      }),
    );
  assert.deepEqual(errors, []);
  console.log("All 12 portraits, mobile introductions and host pickers passed");
} finally {
  await browser.close();
}
