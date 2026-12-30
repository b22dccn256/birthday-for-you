const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const { render } = require("../../build.cjs");
const { themes } = require("../../src/template-engine/registry.cjs");
const dir = "test-results/template-switch/";
fs.mkdirSync(dir, { recursive: true });
const legacy = process.argv.includes("--legacy");
const studio = dir + "Studio.html";
const studio26 = "dist/studio-demo/index.html";
const prior = "test-results/base25/";
const studio25 = prior + "dist/studio-demo/index.html";
const input = prior + "test-results/studio/restored.json";
const read = (f) => fs.readFileSync(f, "utf8");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      offline: true,
      viewport: { width: 1366, height: 820 },
    });
    p.setDefaultTimeout(16000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const click = (s) => p.locator(s).click();
    const save = async (selector, file) => {
      const event = p.waitForEvent("download");
      await click(selector);
      await (await event).saveAs(dir + file);
      return read(dir + file);
    };
    const saved = () =>
      p.waitForFunction(() =>
        document
          .querySelector("#draft-status")
          .textContent.startsWith("Đã lưu"),
      );
    const url = pathToFileURL(studio).href + "#editor";
    if (legacy) {
      fs.copyFileSync(studio25, studio);
      await p.goto(url);
      await p.setInputFiles("#file", input);
      await saved();
      await p.goto("about:blank");
    }
    fs.copyFileSync(studio26, studio);
    await p.goto(url);
    await p.waitForSelector(".themes button");
    if (legacy) {
      await click("#drafts");
      await click("#projects article:first-child button:first-child");
      assert(
        JSON.stringify(JSON.parse(await save("#save", "reopened.json"))) ===
          JSON.stringify(JSON.parse(read(input))),
        "Legacy draft changed",
      );
      console.log("2.5 JSON, IndexedDB, voice and uploaded bytes preserved");
    }
    const first = await save("#save", "start.json");
    const source = JSON.parse(first);
    const target = source.theme === "sakura" ? "stars" : "sakura";
    const choice = (id) => '[data-theme="' + id + '"][data-version="1"]';
    await click(choice(target));
    assert(
      await p.locator("#export").evaluate((el) => !!el.closest("[inert]")),
    );
    await click("#cancel-template");
    assert(
      first === (await save("#save", "cancel.json")),
      "Cancel mutated data",
    );
    await click(choice(target));
    await click("#apply-template");
    const undone = p.waitForEvent(
      "framenavigated",
      (f) => !!f.parentFrame() && f.url() === "about:srcdoc",
    );
    await click("#undo-template");
    await undone;
    assert(first === (await save("#save", "undo.json")), "Undo mutated data");
    const times = [];
    const ids = ["winter", "stars", "amber", "sakura"].filter(
      (id) => id !== source.theme,
    );
    const preview = async (id) => {
      const frame = p.frameLocator("iframe");
      await frame
        .locator("#steps button")
        .first()
        .waitFor({ state: "attached" });
      await frame.locator("#card-data").evaluate((el, id) => {
        if (JSON.parse(el.textContent).theme !== id)
          throw Error("Stale preview for " + id);
      }, id);
    };
    await preview(source.theme);
    for (let i = 0; i < 30; i++) {
      const id = ids[i % ids.length];
      const start = Date.now();
      const loaded = p.waitForEvent("framenavigated", (f) => !!f.parentFrame());
      await click(choice(id));
      await loaded;
      await preview(id);
      await click("#apply-template");
      times.push(Date.now() - start);
      assert.equal(p.frames().length, 2);
      assert.equal(await p.locator("iframe").count(), 1);
    }
    await saved();
    const final = JSON.parse(await save("#save", "after.json"));
    for (const k of [
      "recipient",
      "date",
      "sender",
      "letter",
      "links",
      "voice",
      "gifts",
      "chapters",
      "surprise",
      "closing",
    ])
      assert.deepEqual(final[k], source[k]);
    for (const [name, data] of Object.entries(source.assets))
      if (!name.startsWith("shared/"))
        assert(data === final.assets[name], "Lost " + name);
    console.log(
      "30 switches, one preview, cancel and undo OK. Median/max ms",
      times.sort((a, b) => a - b)[15],
      times.at(-1),
    );
    await click("#reset");
    for (const t of themes.filter((t) => t.status !== "archived")) {
      const selector =
        '[data-theme="' + t.id + '"][data-version="' + t.version + '"]';
      if (!(await p.locator(selector + ".active").count())) {
        await click(selector);
        await click("#apply-template");
      }
      await click("#template-sample");
      await saved();
      await click("#export");
      await p.uncheck("#optimize");
      const output = await save(
        "#confirm-export",
        t.id + "-" + t.version + ".html",
      );
      assert(
        output === render(t.sample, "."),
        "Studio / CLI mismatch: " + t.id,
      );
      console.log(t.id, t.version, "HTML identical");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
