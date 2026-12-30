const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { render } = require("../build.cjs");
const base = require("../cards/demo/card.json");
const dir = "test-results/quality";
fs.mkdirSync(dir, { recursive: true });
const long = "KỷNiệm".repeat(10);
const fixture = dir + "/long.html";
fs.writeFileSync(
  fixture,
  render(
    {
      ...base,
      theme: "winter",
      recipient: long,
      letter: [long.repeat(5)],
      gifts: [[long, long]],
      closing: long,
    },
    "cards/demo",
  ),
);

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const weak of [false, true]) {
      const page = await browser.newPage({
        offline: true,
        viewport: { width: weak ? 320 : 390, height: 740 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(12000);
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("request", (req) => {
        if (/^https?:/.test(req.url())) errors.push("external request");
      });
      await page.addInitScript((low) => {
        Object.defineProperty(navigator, "hardwareConcurrency", {
          value: low ? 2 : 8,
        });
        Object.defineProperty(navigator, "deviceMemory", { value: 8 });
      }, weak);
      await page.goto(
        pathToFileURL(weak ? fixture : "dist/demo/index.html").href,
      );
      const click = (selector) => page.locator(selector).click();
      const chapter = async (id) => {
        assert.equal(await page.getAttribute("body", "data-step"), id);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert(overflow <= 1, id + " overflow: " + overflow);
      };
      await chapter("intro");
      await click("#intro button");
      await chapter("album");
      assert.equal(
        await page.getAttribute("body", "data-quality"),
        weak ? "light" : "normal",
      );
      await click("#next");
      const current = await page.textContent("output");
      await click("#quality");
      assert.equal(await page.textContent("output"), current);
      assert.equal(await page.getAttribute("#quality", "aria-pressed"), "true");
      await click("#go");
      await chapter("party");
      assert.equal(await page.getAttribute("#cake", "width"), "416");
      await click("#quality");
      assert.equal(
        await page.getAttribute("#cake", "width"),
        weak ? "416" : "640",
      );
      await click("#quality");
      await click("#skip");
      await chapter("letter");
      await click("#letter article button");
      await chapter("present");
      await page.waitForSelector("#box.real");
      assert.equal(await page.getAttribute("#cube", "width"), "360");
      await click("#quality");
      assert.equal(
        await page.getAttribute("#cube", "width"),
        weak ? "360" : "520",
      );
      await click("#box");
      await page.waitForSelector("#ticket");
      await chapter("present");
      await click("#present [data-to]");
      await chapter("end");
      await page.setViewportSize({ width: 844, height: 390 });
      await chapter("end");
      await click("#quality");
      await click("#secret");
      const download = page.waitForEvent("download");
      await click("#save");
      assert.match((await download).suggestedFilename(), /\.png$/);
      assert.deepEqual(errors, []);
      console.log(
        "Offline quality switch, layout and PNG OK",
        weak ? "low-end simulation" : "normal",
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
