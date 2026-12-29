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
    const p = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 1366, height: 860 },
    });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.goto(
      url(isDemo ? "dist/studio-demo/index.html" : "dist/studio/index.html"),
    );
    const click = (s) => p.locator(s).click();
    const save = async (selector, name) => {
      const event = p.waitForEvent("download");
      await click(selector);
      const file = dir + "/" + name;
      fs.copyFileSync(await (await event).path(), file);
      return fs.readFileSync(file, "utf8");
    };
    await p.waitForSelector("#panel h1");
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
    assert.deepEqual(c, profile);
    const initial = await save("#export", "first.html");
    assert.equal(
      initial === require("../build.cjs").render(profile, seed),
      true,
      "Browser and Node HTML must match",
    );
    await click("#new");
    const fresh = JSON.parse(await save("#save", "new.json"));
    assert(fresh.memories.every((m) => m.file.startsWith("shared/")));
    assert(!fresh.voice && !fresh.links);
    assert(Object.keys(fresh.assets).every((k) => k.startsWith("shared/")));
    await click("#reset");
    await p.evaluate(() => {
      const input = document.querySelector("#panel input");
      input.value = "Mai <b>";
      input.dispatchEvent(new Event("input"));
    });
    await click(".themes button:last-child");
    await click('[data-tab="album"]');
    await p
      .locator("#panel input[type=file]")
      .setInputFiles("assets/jewel.png");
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
    assert.equal(edited.memories[0].id, profile.memories[1].id);
    assert(!edited.chapters.includes("present"));
    assert.equal(edited.lantern, false);
    assert.equal(edited.puzzle, false);
    assert.equal(edited.surprise, "Xin chào {recipient}");
    await click("#reset");
    await p.locator("#file").setInputFiles(dir + "/modified.json");
    await p.waitForFunction(
      () => document.querySelector("#panel input").value === "Mai <b>",
    );
    assert.deepEqual(JSON.parse(await save("#save", "restored.json")), edited);
    await save("#export", "edited.html");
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
