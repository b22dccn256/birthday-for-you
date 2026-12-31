require("./config.cjs");
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const url = (file) => require("node:url").pathToFileURL(file).href;
const dir = "test-results/studio";
fs.mkdirSync(dir, { recursive: true });
const isDemo = process.argv.includes("--demo");
const seed = isDemo ? "cards/demo" : "private";
const profile = JSON.parse(fs.readFileSync(seed + "/card.json", "utf8"));
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    const context = await browser.newContext({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 1366, height: 860 },
    });
    context.setDefaultTimeout(10000);
    const p = await context.newPage();
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.goto(
      url(isDemo ? "dist/studio-demo/index.html" : "dist/studio/index.html") +
        "#editor",
    );
    const click = (s) => p.locator(s).click();
    const save = async (selector, name) => {
      const event = p.waitForEvent("download");
      await click(selector);
      if (selector === "#export") {
        if (name === "first.html") await p.uncheck("#optimize");
        await click("#confirm-export");
      }
      const file = dir + "/" + name;
      fs.copyFileSync(await (await event).path(), file);
      return fs.readFileSync(file, "utf8");
    };
    await p.waitForSelector("#panel h1");
    const recipient = p.locator("#panel input").first();
    const stored = () =>
      p.waitForFunction(() =>
        document
          .querySelector("#draft-status")
          .textContent.startsWith("Đã lưu"),
      );
    await recipient.fill("Draft One");
    await stored();
    await recipient.fill("Draft Two");
    await stored();
    await p.reload();
    await click("#drafts");
    await click("#projects article:first-child button:first-child");
    await p.waitForSelector("#library", { state: "hidden" });
    assert.equal(await recipient.inputValue(), "Draft Two");
    const other = await context.newPage();
    await other.goto(p.url());
    await other.click("#drafts");
    await other.click("#projects article:first-child button:first-child");
    await other.waitForSelector("#library", { state: "hidden" });
    await recipient.fill("Newer edit");
    await stored();
    await other.locator("#panel input").first().fill("Stale edit");
    await other.waitForFunction(() =>
      document.querySelector("#draft-status").textContent.includes("tab khác"),
    );
    await other.close();
    await click("#drafts");
    await click("#projects article:first-child button:nth-child(3)");
    await p.waitForSelector("#library", { state: "hidden" });
    assert.equal(await recipient.inputValue(), "Draft Two");
    await click("#drafts");
    await p.waitForSelector("#projects article:nth-child(2)");
    await click("#projects article:first-child button:nth-child(2)");
    await click("#drafts");
    await p.waitForSelector("#projects article:nth-child(3)");
    p.once("dialog", (dialog) => dialog.accept());
    await click("#projects article:last-child button:last-child");
    await p.waitForFunction(
      () => document.querySelectorAll("#projects article").length === 2,
    );
    await click("#library form button");
    await click("#reset");
    assert.equal(await p.isVisible("#file"), false);
    assert.equal(
      await p.evaluate(
        () => document.querySelector("input[placeholder='DD/MM/YYYY']").value,
      ),
      profile.date.split("-").reverse().join("/"),
    );
    await p.waitForTimeout(1200);
    await p.screenshot({ path: dir + "/screen.png" });
    const { assets, ...c } = JSON.parse(await save("#save", "first.json"));
    assert.deepEqual(c, { themeVersion: 1, ...profile });
    const initial = await save("#export", "first.html");
    assert.equal(
      initial === require("../build.cjs").render(profile, seed),
      true,
      "Browser and Node HTML must match",
    );
    await click("#more summary");
    await click("#new");
    const fresh = JSON.parse(await save("#save", "new.json"));
    assert(fresh.memories.every((m) => m.file.startsWith("shared/")));
    assert(!fresh.voice && !fresh.links);
    assert(Object.keys(fresh.assets).every((k) => k.startsWith("shared/")));
    const jpeg = await p.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 2600;
      canvas.height = 1300;
      const ctx = canvas.getContext("2d");
      for (let x = 0; x < 2600; x++) {
        ctx.fillStyle = x % 2 ? "#693246" : "#fff";
        ctx.fillRect(x, 0, 1, 1300);
      }
      return canvas.toDataURL("image/jpeg", 1);
    });
    await click('[data-tab="album"]');
    await p.locator("#panel input[type=file]").setInputFiles({
      name: "large.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from(jpeg.split(",")[1], "base64"),
    });
    await p.waitForSelector("#panel .item:nth-last-child(5)");
    await click("#export");
    await p.check("#optimize");
    await p.waitForSelector("#confirm-export:enabled");
    assert((await p.textContent("#review-size")).includes("Giảm"));
    const smaller = await save("#confirm-export", "smaller.html");
    assert(!smaller.includes(jpeg));
    const mobile = await context.newPage();
    await mobile.setViewportSize({ width: 360, height: 740 });
    await mobile.goto(url(dir + "/smaller.html"));
    await mobile.click("#intro button");
    await mobile.click("#browse");
    const dimensions = await mobile
      .locator(".previews button:last-child img")
      .evaluate(async (image) => {
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      });
    assert.deepEqual(dimensions, [1920, 960]);
    await mobile.close();
    const original = JSON.parse(await save("#save", "original.json"));
    assert(Object.values(original.assets).includes(jpeg));
    await click("#export");
    await p.uncheck("#optimize");
    const full = await save("#confirm-export", "full.html");
    assert(full.includes(jpeg) && smaller.length < full.length);
    console.log(
      "HTML bytes, original and optimized:",
      Buffer.byteLength(full),
      Buffer.byteLength(smaller),
    );
    original.assets[original.memories.at(-1).file] =
      "data:image/jpeg;base64,YmFk";
    original.recipient = "Broken media";
    await p.locator("#file").setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(original)),
    });
    await p.waitForFunction(
      () => document.querySelector("#panel input").value === "Broken media",
    );
    await click("#export");
    await p.waitForFunction(() =>
      document
        .querySelector("#review-warning")
        .textContent.includes("Không đọc được ảnh"),
    );
    assert(await p.isDisabled("#confirm-export"));
    await click("#review form button");
    await stored();
    await click("#reset");
    await p.evaluate(() => {
      const input = document.querySelector("#panel input");
      input.value = "Mai <b>";
      input.dispatchEvent(new Event("input"));
    });
    await click('[data-theme="winter"][data-version="1"]');
    if (await p.isVisible("#apply-template")) await click("#apply-template");
    await click('[data-tab="album"]');
    await p
      .locator("#panel input[type=file]")
      .setInputFiles("test-results/fixtures/photos/0.png");
    await p.waitForFunction(
      (n) => document.querySelectorAll(".item").length === n,
      profile.memories.length + 1,
    );
    await click(".item:first-of-type button:nth-of-type(2)");
    await click('[data-tab="flow"]');
    await click('input[aria-label="Mở quà"]');
    await click("#enable-lantern");
    await click("#enable-puzzle");
    await p.evaluate(() => {
      const note = document.querySelector("#surprise-note");
      note.value = "Xin chào {recipient}";
      note.dispatchEvent(new Event("input"));
    });
    await click("#desktop");
    const edited = JSON.parse(await save("#save", "modified.json"));
    assert.equal(edited.theme, "winter");
    assert.equal(edited.themeVersion, 1);
    assert.equal(edited.memories[0].id, profile.memories[1].id);
    assert(!edited.chapters.includes("present"));
    assert.equal(edited.lantern, false);
    assert.equal(edited.puzzle, false);
    assert.equal(edited.surprise, "Xin chào {recipient}");
    await click("#reset");
    // Open an unversioned profile with uploaded media, then reopen its saved draft.
    const legacy = structuredClone(edited);
    delete legacy.themeVersion;
    if (!legacy.voice) {
      const file = "audio/sample.wav";
      legacy.voice = { file, transcript: "Lời chúc mẫu" };
      legacy.assets[file] =
        "data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==";
      edited.voice = legacy.voice;
      edited.assets[file] = legacy.assets[file];
    }
    await p.locator("#file").setInputFiles({
      name: "legacy.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(legacy)),
    });
    await p.waitForFunction(
      () => document.querySelector("#panel input").value === "Mai <b>",
    );
    await stored();
    await click("#reset");
    await click("#drafts");
    await click("#projects article:first-child button:first-child");
    await p.waitForSelector("#library", { state: "hidden" });
    assert.deepEqual(JSON.parse(await save("#save", "restored.json")), edited);
    const output = await save("#export", "edited.html");
    assert(!output.includes(edited.gifts[0][0]), "Hidden gift leaked");
    await click('[data-tab="flow"]');
    await click('input[aria-label="Album"]');
    const reduced = JSON.parse(await save("#save", "reduced.json"));
    assert.deepEqual(reduced.assets, edited.assets);
    const compact = await save("#export", "reduced.html");
    const added = reduced.memories.find(
      (m) => !profile.memories.some((old) => old.id === m.id),
    );
    assert(
      !compact.includes(reduced.assets[added.file]),
      "Hidden photo leaked",
    );
    const viewer = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
    });
    viewer.setDefaultTimeout(8000);
    viewer.on("pageerror", (e) => errors.push(e.message));
    await viewer.goto(url(dir + "/reduced.html"));
    await viewer.locator("#intro button").click();
    await viewer.locator("#secret").click();
    await viewer.locator("#orb img").evaluate((img) => img.decode());
    await viewer.close();
    await p.setViewportSize({ width: 360, height: 740 });
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await p.waitForTimeout(2300);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.screenshot({ path: dir + "/mobile.png", fullPage: false });
    await p.goto(url(dir + "/edited.html"));
    assert.equal(await p.locator("#intro h1").textContent(), "Gửi Mai <b>,");
    await click("#intro button");
    assert(!(await p.isVisible("#play-puzzle")));
    await click("#secret");
    for (let i = 0; i < 3; i++) await click("#orb");
    assert.equal(
      await p.locator("#hidden-note").textContent(),
      "Xin chào Mai <b>",
    );
    await p.keyboard.press("Escape");
    await click("#browse");
    assert.equal(
      await p.locator(".previews button").count(),
      profile.memories.length + 1,
    );
    await click(".previews button:last-child");
    await p.evaluate(() => document.querySelector(".card img").decode());
    await click("#skip");
    await click("#letter article button");
    await p.waitForSelector("#end");
    assert(!(await p.isVisible("#make-wish")));
    assert.deepEqual(errors, []);
    require("node:child_process").execFileSync(
      process.execPath,
      ["tests/offline.cjs"],
      {
        env: {
          ...process.env,
          CARD_TEST: isDemo ? "demo" : "personal",
          STUDIO_EXPORT: dir + "/first.html",
        },
        stdio: "inherit",
      },
    );
    console.log(
      "Studio JSON round trip, HTML parity, offline navigation and image upload OK",
    );
  } finally {
    await browser.close();
  }
})();
