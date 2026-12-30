const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { firefox, webkit, chromium } = require("playwright-core");
const version = require("../package.json").version;
const fs = require("node:fs");
const dir = "test-results/browsers";
fs.mkdirSync(dir, { recursive: true });

async function journey(page, name, url, tap) {
  const errors = [];
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  const action = (selector) =>
    tap ? page.locator(selector).tap() : page.locator(selector).click();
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
  await action("#next");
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
  if (process.argv.includes("--android")) {
    const http = require("node:http");
    const ten = process.argv.includes("--ten");
    const demo = ten ? "test-results/media/ten.html" : "dist/demo/index.html";
    fs.accessSync(demo);
    const server = http.createServer((req, res) => {
      if (req.url !== "/") return res.writeHead(404).end();
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      fs.createReadStream(demo).pipe(res);
    });
    await new Promise((resolve) => server.listen(8255, "127.0.0.1", resolve));
    let browser;
    try {
      browser = await chromium.connectOverCDP("http://127.0.0.1:9255");
      const page = await browser.contexts()[0].newPage();
      console.log("Android Chrome", browser.version());
      await journey(
        page,
        ten ? "android-ten" : "android",
        "http://127.0.0.1:8255/",
        false,
      );
      await page.close();
    } finally {
      server.close();
      server.closeAllConnections();
      await browser?.close();
    }
    return;
  }
  for (const [name, engine] of [
    ["webkit", webkit],
    ["webview", chromium],
    ["firefox", firefox],
  ]) {
    if (process.argv[2] && process.argv[2] !== name) continue;
    const browser = await engine.launch(
      name === "webview" ? { channel: "chrome" } : {},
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
      await journey(
        page,
        name,
        pathToFileURL("dist/demo/index.html").href,
        mobile,
      );
      if (fs.existsSync("dist/sakura/index.html")) {
        await journey(
          page,
          name + "-sakura",
          pathToFileURL("dist/sakura/index.html").href,
          mobile,
        );
      }
      await page.goto(pathToFileURL("dist/studio-demo/index.html").href);
      await page.waitForSelector("#panel h1");
      await page.click("#export");
      await page.waitForSelector("#confirm-export:enabled");
      assert(
        await page
          .locator("#review")
          .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      );
      console.log(name, "Studio offline export review OK");
    } finally {
      await browser.close();
    }
  }
})();
