const fs = require("node:fs");
const http = require("node:http");
const assert = require("node:assert/strict");
const { chromium, _android } = require("playwright-core");

// Only these generated demo files can be served to the emulator over adb reverse.
const cards = {
  amber: "dist/demo/index.html",
  sakura: "dist/sakura/index.html",
  winter: "dist/templates/winter/v1/index.html",
  stars: "dist/templates/stars/v1/index.html",
  ten: "test-results/media/ten.html",
};
const origin = "http://127.0.0.1:8255";

// Read-only ntfy subscription fixture. No accounts, external service or publish endpoint.
function inbox() {
  const item = {
    id: Date.now().toString(36).padStart(12, "0"),
    time: Math.floor(Date.now() / 1000),
    event: "message",
    topic: "birthdayqa",
    title: "Birthday For You · Sakura",
    message: origin + "/sakura",
    click: origin + "/sakura",
    priority: 3,
  };
  return (req, res) => {
    if (req.method !== "GET") return false;
    const path = req.url.split("?")[0];
    if (path === "/birthdayqa/json") {
      console.log("Demo inbox read");
      res.writeHead(200, {
        "Content-Type": "application/x-ndjson; charset=utf-8",
      });
      res.end(JSON.stringify(item) + "\n");
      return true;
    }
    if (path === "/v1/health" || path === "/birthdayqa/auth") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, healthy: true }));
      return true;
    }
    return false;
  };
}

// Existing CDP contexts cannot opt in to Playwright's hasTouch flag.
async function androidTap(page) {
  const session = await page.context().newCDPSession(page);
  return async (selector) => {
    const locator = page.locator(selector);
    await locator.click({ trial: true });
    const box = await locator.boundingBox();
    assert(box, "Missing touch target " + selector);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
}

async function keyboard(page, tap) {
  const before = await page.evaluate(() => visualViewport.height);
  async function typeWithKeyboard(selector, name) {
    const previous = await page.inputValue(selector);
    await tap(selector);
    const visible = await page.waitForFunction(
      ({ selector, before }) => {
        const field = document.querySelector(selector);
        const rect = field.getBoundingClientRect();
        const panel = document.querySelector("#panel").getBoundingClientRect();
        const { height, offsetTop } = visualViewport;
        if (
          document.activeElement !== field ||
          height >= before - 100 ||
          rect.top < Math.max(panel.top, offsetTop) - 1 ||
          rect.bottom > Math.min(panel.bottom, height + offsetTop) + 1
        )
          return false;
        return {
          height,
          top: rect.top - offsetTop,
          bottom: rect.bottom - offsetTop,
        };
      },
      { selector, before },
    );
    console.log(
      name,
      "before",
      before,
      "with Android keyboard",
      await visible.jsonValue(),
    );
    await page.screenshot({
      path: "test-results/browsers/android-keyboard-" + name + ".png",
    });
    await page.keyboard.insertText(" QA");
    assert.notEqual(await page.inputValue(selector), previous);
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForFunction((h) => visualViewport.height > h - 100, before);
  }
  const sender = "#panel label:nth-of-type(3) input";
  await typeWithKeyboard(sender, "sender");
  await tap("#sheet-up");
  await page.waitForSelector('[data-sheet="high"]');
  await tap('[data-tab="letter"]');
  await typeWithKeyboard("#panel textarea", "letter");
  await tap('[data-tab="card"]');
  assert((await page.inputValue(sender)).includes("QA"));
  await tap('[data-tab="letter"]');
  assert((await page.inputValue("#panel textarea")).includes("QA"));
  await page.waitForFunction(() =>
    document.querySelector("#draft-status").textContent.startsWith("Đã lưu"),
  );
  console.log("Android letter visible, input retained across tabs and saved");
}

async function studio(page, checkKeyboard) {
  const tap = await androidTap(page);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin + "/studio#editor", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector(".themes button.active");
  if (checkKeyboard) {
    await keyboard(page, tap);
    assert.deepEqual(errors, []);
    return;
  }
  const current = await page
    .locator(".themes button.active")
    .getAttribute("data-theme");
  const target = current === "sakura" ? "stars" : "sakura";
  const select = (id) =>
    '.themes button[data-theme="' + id + '"][data-version="1"]';
  await tap(select(target));
  await tap("#cancel-template");
  await page.waitForSelector(select(current) + ".active");
  await tap(select(target));
  await tap("#apply-template");
  await page.waitForSelector(select(target) + ".active");
  await tap("#undo-template");
  await page.waitForSelector(select(current) + ".active");
  assert.equal(await page.locator("iframe").count(), 1);
  await tap("#export");
  await page.waitForSelector("#confirm-export:enabled");
  assert(
    await page
      .locator("#review")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await page.screenshot({ path: "test-results/browsers/android-studio.png" });
  assert.deepEqual(errors, []);
  console.log("Android Studio cancel, apply, undo and export review OK");
}

async function runWebView(journey, ids) {
  const pkg = "dev.birthday.qa26";
  const devices = await _android.devices({ omitDriverInstall: true });
  try {
    const device = devices.find((d) => d.serial() === "emulator-5576");
    assert(device, "Launch the dedicated Android emulator on port 5576");
    const stop = () => device.shell("am force-stop " + pkg);
    for (const id of ids) {
      await stop();
      await device.shell(
        "am start -W -n " + pkg + "/.Preview --es theme " + id,
      );
      try {
        const view = await device.webView({ pkg }, { timeout: 30000 });
        const page = await view.page();
        await page.waitForSelector("#intro button", { timeout: 60000 });
        assert.equal(page.url(), "file:///android_asset/" + id + ".html");
        await journey(
          page,
          "android-webview-" + id,
          null,
          await androidTap(page),
        );
      } finally {
        await stop();
      }
    }
  } finally {
    await Promise.all(devices.map((d) => d.close()));
  }
}

async function run(journey, args) {
  if (
    args.some(
      (a) =>
        ![
          "--all",
          "--ten",
          "--webview",
          "--from-message",
          "--keyboard",
        ].includes(a),
    ) ||
    (args.length > 1 &&
      !(
        args.length === 2 &&
        args.includes("--all") &&
        args.includes("--webview")
      ))
  )
    throw Error(
      "Use --all, --ten, --keyboard, --from-message or --webview [--all]",
    );
  const checkKeyboard = args.includes("--keyboard");
  const fromMessage = args.includes("--from-message");
  const ids = checkKeyboard
    ? []
    : fromMessage
      ? ["sakura"]
      : args.includes("--all")
        ? ["winter", "amber", "sakura", "stars"]
        : [args.includes("--ten") ? "ten" : "amber"];
  if (args.includes("--webview")) return runWebView(journey, ids);
  const routes = new Map(ids.map((id) => ["/" + id, cards[id]]));
  if (args.includes("--all") || checkKeyboard)
    routes.set("/studio", "dist/studio-demo/index.html");
  for (const file of routes.values()) fs.accessSync(file);
  const readInbox = fromMessage && inbox();
  const server = http.createServer((req, res) => {
    if (readInbox && readInbox(req, res)) return;
    const file = routes.get(req.url);
    if (!file || req.method !== "GET") return res.writeHead(404).end();
    if (fromMessage) console.log("Card requested", req.url);
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject).listen(8255, "127.0.0.1", resolve);
  });
  let browser;
  try {
    browser = await chromium.connectOverCDP("http://127.0.0.1:9255");
    const context = browser.contexts()[0];
    console.log("Android Chrome", browser.version());
    if (fromMessage) {
      const url = origin + "/sakura";
      const existing = new Set(context.pages().filter((p) => p.url() === url));
      console.log("Open this URL from the emulator messaging app:", url);
      // Never navigate the page here. Require the click in the other app.
      const limit = Date.now() + 240000;
      while (Date.now() < limit) {
        const page = context
          .pages()
          .find((p) => p.url() === url && !existing.has(p));
        if (page) {
          await page.waitForSelector("#intro button", { timeout: 60000 });
          await page.screenshot({
            path: "test-results/browsers/android-message-intro.png",
          });
          await journey(page, "android-message", null, await androidTap(page));
          await page.close();
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      throw Error("No new Chrome page opened from the message");
    }
    for (const id of ids) {
      const page = await context.newPage();
      try {
        await journey(
          page,
          "android-" + id,
          origin + "/" + id,
          await androidTap(page),
        );
      } finally {
        await page.close();
      }
    }
    if (routes.has("/studio")) {
      const page = await context.newPage();
      try {
        await studio(page, checkKeyboard);
      } finally {
        await page.close();
      }
    }
  } finally {
    server.close();
    server.closeAllConnections();
    await browser?.close();
  }
}
module.exports = { run };
