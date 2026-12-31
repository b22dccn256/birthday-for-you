const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { version } = require("../../package.json");
const base =
  process.argv[2] || path.join("dist", "Birthday-For-You-" + version);
const files = [
  "Ho-bang.html",
  "Nang-am.html",
  "Sakura-Memories.html",
  "A-Thousand-Stars.html",
];
const url = (name) => pathToFileURL(path.join(base, name)).href;
(async () => {
  assert.deepEqual(
    fs.readdirSync(base).sort(),
    [...files, "Studio.html", "Huong-dan.txt"].sort(),
  );
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (req) => {
      if (/^https?:/i.test(req.url())) errors.push(req.url());
    });
    await page.goto(url("Studio.html"));
    assert.equal(await page.getAttribute("body", "data-version"), version);
    await page.click("#choose");
    await page.waitForSelector("[data-template]");
    assert.equal(await page.locator("[data-template]").count(), files.length);
    await page.locator(".use").first().click();
    await page.locator(".new-card input").first().fill("Minh");
    await page.fill(".new-card input[type=date]", "2001-12-09");
    await page.click(".new-card .primary");
    await page.waitForSelector("#include-album");
    for (const [width, height] of [
      [360, 800],
      [390, 844],
      [412, 915],
      [844, 390],
      [768, 1024],
      [1024, 768],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          document.querySelector("#stage iframe").getBoundingClientRect()
            .height > 0,
      );
      assert.equal(await page.locator("iframe").count(), 1);
    }
    await page.click("#step-next");
    await page.click("#step-next");
    await page.click("#step-next");
    await page.waitForSelector("#confirm-export:enabled");
    const downloaded = page.waitForEvent("download");
    await page.click("#confirm-export");
    const output = "test-results/verified-studio-export.html";
    await (await downloaded).saveAs(output);
    await page.goto(pathToFileURL(output).href);
    assert.match(await page.textContent("#intro h1"), /Minh/);
    await page.click("#intro button");
    await page.waitForSelector("body[data-step=album]");
    for (const file of files) {
      await page.goto(url(file));
      assert.equal(
        await page.getAttribute('meta[name="application-name"]', "content"),
        "Birthday For You " + version,
      );
      await page.click("#intro button");
      await page.waitForSelector("body[data-step=album]");
      await page.click("#skip");
      await page.waitForSelector("body[data-step=letter]");
      console.log(file, "offline album and letter OK");
    }
    assert.deepEqual(errors, []);
    console.log(
      "Bundle validated offline at 9 editor sizes, 4 standalone samples and one newly exported card",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
