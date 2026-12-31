const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { firefox, webkit, chromium } = require("playwright-core");
const version = require("../package.json").version;
const fs = require("node:fs");
const dir = "test-results/browsers";
fs.mkdirSync(dir, { recursive: true });

async function journey(page, name, url, action) {
  const errors = [];
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => errors.push(e.message));
  if (url)
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  async function check(id) {
    await page.waitForSelector("body[data-step=" + id + "]");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    assert(overflow <= 1, name + " " + id + " horizontal overflow " + overflow);
  }
  assert.equal(
    await page.getAttribute('meta[name="application-name"]', "content"),
    "Birthday For You " + version,
  );
  await check("intro");
  assert.equal(await page.isVisible("#browser-tip"), name.includes("webview"));
  await action("#intro button");
  await check("album");
  if (name.includes("webview")) {
    assert(
      await page
        .locator("#music")
        .evaluate((el) => el.getBoundingClientRect().top >= 24),
    );
  }
  await action("#quality");
  await page.waitForSelector(
    'body[data-quality="light"] #quality[aria-pressed="true"]',
  );
  await action("#next");
  await page.waitForFunction(() =>
    /02/.test(document.querySelector("output").textContent),
  );
  assert.match(await page.textContent("output"), /02/);
  await page.screenshot({ path: dir + "/" + name + "-album.png" });
  await action("#go");
  await check("party");
  await action("#blow");
  await check("letter");
  await action("#seal");
  await action("#letter article button");
  await check("present");
  await action("#box");
  await page.waitForSelector("#ticket");
  await action("#present [data-to]");
  await check("end");
  await action("#end [data-to]");
  await check("intro");
  assert.deepEqual(errors, []);
  console.log(name, "six chapters, light mode, return OK");
}

(async () => {
  if (
    process.argv[2] &&
    !["--android", "firefox", "webkit", "webview"].includes(process.argv[2])
  )
    throw Error("Unknown browser target: " + process.argv[2]);
  if (process.argv.includes("--android"))
    return require("./android.cjs").run(journey, process.argv.slice(3));
  for (const [name, engine] of [
    ["webkit", webkit],
    ["webview", chromium],
    ["firefox", firefox],
  ]) {
    if (process.argv[2] && process.argv[2] !== name) continue;
    const browser = await engine.launch(
      name === "webview"
        ? { channel: "chrome" }
        : name === "firefox"
          ? require("./firefox-local.cjs").options(firefox)
          : {},
    );
    try {
      const mobile = name !== "firefox";
      const page = await browser.newPage({
        offline: true,
        viewport: { width: mobile ? 390 : 844, height: mobile ? 844 : 390 },
        reducedMotion: "reduce",
        isMobile: mobile,
        hasTouch: mobile,
        ...(name === "webview"
          ? { userAgent: "Mozilla/5.0 (Linux; Android 14; wv) Zalo" }
          : {}),
      });
      console.log(name, browser.version());
      const action = (selector) =>
        mobile ? page.locator(selector).tap() : page.locator(selector).click();
      await journey(
        page,
        name,
        pathToFileURL("dist/demo/index.html").href,
        action,
      );
      if (fs.existsSync("dist/sakura/index.html")) {
        await journey(
          page,
          name + "-sakura",
          pathToFileURL("dist/sakura/index.html").href,
          action,
        );
      }
      for (const id of ["winter", "stars"]) {
        const file = "dist/templates/" + id + "/v1/index.html";
        if (fs.existsSync(file))
          await journey(
            page,
            name + "-" + id,
            pathToFileURL(file).href,
            action,
          );
      }
      await page.goto(
        pathToFileURL("dist/studio-demo/index.html").href + "#editor",
      );
      await page.waitForSelector("#panel h1");
      await page.click("#export");
      await page.waitForSelector("#confirm-export:enabled");
      assert(
        await page
          .locator("#review")
          .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      );
      console.log(name, "Studio offline export review OK");
      await action("#review form button");
      await action("#home");
      await page.waitForSelector("[data-template]");
      assert.equal(page.frames().length, 1);
      await action('[data-template="sakura@1"] .art');
      await page
        .frameLocator("#popup iframe")
        .locator("#intro button")
        .waitFor();
      await action("#popup .primary");
      await page.waitForSelector('.themes .active[data-theme="sakura"]');
      await page.waitForFunction(() =>
        document
          .querySelector("#draft-status")
          .textContent.startsWith("Đã lưu"),
      );
      assert.equal(page.frames().length, 2);
      await action("#home");
      await page.waitForSelector(".project");
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      console.log(name, "Dashboard, live preview and draft OK");
    } finally {
      await browser.close();
    }
  }
})();
