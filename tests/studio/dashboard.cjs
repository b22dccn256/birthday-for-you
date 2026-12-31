const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const dir = "test-results/dashboard/";
const source = "dist/studio-demo/index.html";
const path = dir + "Studio.html";
const url = pathToFileURL(path).href;
fs.mkdirSync(dir, { recursive: true });
const prior = process.argv[2];

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 1366, height: 844 },
    });
    const errors = [];
    context.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    context.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const p = await context.newPage();
    p.setDefaultTimeout(18000);
    const click = (s) => p.locator(s).first().click();
    const count = async (s, n) =>
      p.waitForFunction(
        ([s, n]) => document.querySelectorAll(s).length === n,
        [s, n],
      );
    const saved = () =>
      p.waitForFunction(() =>
        document
          .querySelector("#draft-status")
          .textContent.startsWith("Đã lưu"),
      );
    const field = p.locator("#panel input").first();
    const manage = () => click(".project .more");
    const home = () => click("#home");
    const download = async (selector) => {
      const event = p.waitForEvent("download");
      await click(selector);
      return JSON.parse(fs.readFileSync(await (await event).path(), "utf8"));
    };
    const goto = async () => {
      await p.goto(url);
      await p.waitForSelector("[data-template]");
    };
    if (prior) {
      fs.copyFileSync(prior, path);
      await p.goto(url + "#editor");
      await field.fill("Dự án cũ");
      await saved();
      await field.fill("Bản thứ hai");
      await saved();
      const before = await download("#save");
      await p.goto("about:blank");
      fs.copyFileSync(source, path);
      await goto();
      await click(".project .art");
      assert.deepEqual(await download("#save"), before);
      await home();
      await manage();
      await click("#popup button:has-text('Khôi phục v1')");
      await count(".project", 2);
      await click(".project .art");
      assert.equal(await field.inputValue(), "Dự án cũ");
      assert.deepEqual(errors, []);
      console.log(
        "Previous Studio JSON, assets and two revisions preserved at the same pathname",
      );
      return;
    }
    fs.copyFileSync(source, path);
    await goto();
    const templates = await p.locator("[data-template]").count();
    assert(templates > 0);
    for (const width of [360, 390, 768, 1024, 1366]) {
      await p.setViewportSize({ width, height: 844 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width === 390 || width === 1366)
        await p.screenshot({
          path: dir + "home-" + width + ".png",
          fullPage: true,
        });
    }
    assert.equal(p.frames().length, 1);
    const sakura = '[data-template="sakura@1"]';
    await click(sakura + " .favorite");
    await p.reload();
    await click('[data-page="favorites"]');
    await p.waitForSelector(sakura);
    await click(sakura + " .art");
    await p.frameLocator("#popup iframe").locator("#intro button").waitFor();
    await p.keyboard.press("Escape");
    await count("iframe", 0);
    await count(".project", 0);
    await click(sakura + " .use");
    await field.fill("Hà My");
    await saved();
    await click('[data-theme="stars"]');
    await click("#apply-template");
    await click("#undo");
    await p.waitForSelector('.themes .active[data-theme="sakura"]');
    await click("#redo");
    await p.waitForSelector('.themes .active[data-theme="stars"]');
    assert.equal(await field.inputValue(), "Hà My");
    await saved();
    await home();
    await count(".project", 1);
    await manage();
    await p.fill("#popup input", "Tiệc tháng Tư");
    await click("#popup button:has-text('Đổi tên')");
    await p.waitForSelector('.project h3:has-text("Tiệc tháng Tư")');
    await p.fill("#query", "tiec thang tu");
    await count(".project", 1);
    await p.fill("#query", "absent");
    await count(".project", 0);
    await p.fill("#query", "");
    await click(".project .favorite");
    await p.waitForSelector('.project [aria-pressed="true"]');
    await manage();
    const copy = await download("#popup button:has-text('Sao lưu JSON')");
    assert.equal(copy.recipient, "Hà My");
    assert.equal(copy.theme, "stars");
    assert(copy.assets[copy.memories[0].file]);
    await manage();
    await click("#popup button:has-text('Nhân bản')");
    await count(".project", 2);
    await manage();
    await click("#popup button:has-text('thùng rác')");
    await count(".project", 1);
    await click('[data-page="trash"]');
    await click(".project button:has-text('Khôi phục')");
    await count(".project", 0);
    await click('[data-page="projects"]');
    await count(".project", 2);
    await p.reload();
    await p.waitForSelector(".project");
    await click('[data-page="favorites"]');
    await count(".project", 1);
    await click(".project .art");
    assert.deepEqual(await download("#save"), copy);
    await home();
    await p.setInputFiles("#file", {
      name: "backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(copy)),
    });
    await saved();
    assert.deepEqual(await download("#save"), copy);
    await home();
    await count(".project", 3);
    await click("#create");
    await p.selectOption(".new-card select", "amber@1");
    await p.locator(".new-card input").first().fill("Lan Anh");
    await p.fill(".new-card input[type=date]", "2000-07-08");
    await click(".new-card .primary");
    await saved();
    const custom = await download("#save");
    assert.equal(custom.recipient, "Lan Anh");
    assert.equal(custom.date, "2000-07-08");
    assert.equal(custom.theme, "amber");
    // An old tab cannot restore a deleted project by autosaving.
    const other = await context.newPage();
    await other.goto(url);
    await other.click(".project:has-text('Lan Anh') .more");
    await other.click("#popup button:has-text('thùng rác')");
    await other.waitForSelector(".project:has-text('Lan Anh')", {
      state: "detached",
    });
    await other.close();
    await field.fill("Nội dung cục bộ");
    await p.waitForFunction(() =>
      document.querySelector("#draft-status").textContent.includes("tab khác"),
    );
    await home();
    assert(await p.isVisible("#editor"));
    assert.equal((await download("#save")).recipient, "Nội dung cục bộ");
    await home();
    await click('[data-page="trash"]');
    await click(".project button:has-text('Khôi phục')");
    await count(".project", 0);
    await click('[data-page="projects"]');
    await p.waitForSelector(".project:has-text('Lan Anh')");
    console.log(
      "Custom project, stale tab, local backup and trash conflict OK",
    );
    console.log(
      "Gallery, preview, undo/redo, rename, favorites, search, duplicate, trash, restore and JSON backup OK",
    );

    // Insert a hundred legacy metadata records. No media should be loaded for this list.
    await p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open(
            "birthday-studio:" + location.pathname,
          );
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const db = request.result,
              tx = db.transaction("projects", "readwrite");
            for (let i = 0; i < 100; i++)
              tx.objectStore("projects").put({
                id: "legacy-" + i,
                revision: 1,
                updated: i + 1,
                recipient: "Legacy " + i,
                theme: "winter",
              });
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onabort = () => reject(tx.error);
          };
        }),
    );
    await p.addInitScript(() => {
      window.reads = 0;
      for (const name of ["get", "getAll", "openCursor"]) {
        const method = IDBObjectStore.prototype[name];
        IDBObjectStore.prototype[name] = function (...args) {
          if (this.name === "versions") window.reads++;
          return method.apply(this, args);
        };
      }
    });
    await p.reload();
    await click('[data-page="projects"]');
    await count(".project", 104);
    await p.fill("#query", "legacy 98");
    await count(".project", 1);
    assert.equal(await p.evaluate(() => window.reads), 0);
    await p.goto("about:blank");
    const html = fs.readFileSync(source, "utf8");
    const expanded = html.replace(
      /(<script type="application\/json" id="seed">)([^<]+)(<\/script>)/,
      (_, start, json, end) => {
        const seed = JSON.parse(json);
        for (let i = seed.catalog.length; i < 100; i++) {
          const id = "mock-" + i;
          seed.catalog.push({
            ...seed.catalog[0],
            id,
            name: "Sample " + i,
            sample: { ...seed.catalog[0].sample, theme: id },
          });
        }
        return start + JSON.stringify(seed).replaceAll("<", "\\u003c") + end;
      },
    );
    fs.writeFileSync(path, expanded);
    await goto();
    await click('[data-page="gallery"]');
    await count("[data-template]", 100);
    await p.fill("#query", "sample 99");
    await count("[data-template]", 1);
    assert.equal(p.frames().length, 1);
    assert.deepEqual(errors, []);
    console.log(
      "100 legacy projects without media reads, 100 static templates, offline layout and search OK",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
