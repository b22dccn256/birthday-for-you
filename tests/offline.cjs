const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const { file, demo, count } = require("./target.cjs");
const url = (f) => require("node:url").pathToFileURL(f).href;
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 390, height: 844 },
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.goto(url(file));
    const c = JSON.parse(await p.locator("#card-data").textContent());
    assert.equal(c.memories.length, count);
    if (demo) {
      assert.equal(c.recipient, "An");
      assert.equal(await p.locator("footer a").count(), 0);
    } else {
      const profile = JSON.parse(fs.readFileSync("private/card.json", "utf8"));
      assert.deepEqual(c.gifts, profile.gifts);
      for (const [i, m] of profile.memories.entries()) {
        assert.equal(c.memories[i].caption, m.caption);
        assert(
          c.memories[i].src.endsWith(
            fs.readFileSync("private/" + m.file, "base64"),
          ),
        );
      }
    }
    await p.locator("#intro button").click();
    await p.locator("#browse").click();
    await p.evaluate(async () => {
      for (const im of document.querySelectorAll(".previews img")) {
        im.loading = "eager";
        await im.decode();
      }
    });
    await p.locator("#timeline").click();
    assert.equal(await p.locator(".timeline button").count(), count);
    if (demo) assert.equal(await p.locator(".timeline time").count(), 4);
    await p.screenshot({
      path: "test-results/" + (demo ? "demo" : "tran") + "-timeline.png",
    });
    await p.locator(".previews button:last-child").press("Enter");
    assert.equal(
      await p.locator("output").textContent(),
      String(count).padStart(2, "0") + " / " + String(count).padStart(2, "0"),
    );
    await p.locator("#skip").click();
    await p.waitForSelector("#letter article");
    await p.setViewportSize({ width: 844, height: 390 });
    for (const selector of [
      "#letter article button",
      "#present [data-to]",
      "#end [data-to]",
    ]) {
      await p.locator(selector).click();
    }
    await p.waitForSelector("#intro");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(url("test-results/fixtures/0.html"));
    const click = (s) => p.locator(s).click();
    await click("#intro button");
    assert.equal(await p.evaluate(() => document.activeElement.id), "party");
    await click("#blow");
    await p.waitForSelector("#album");
    assert(await p.locator("#next").isDisabled());
    await click("#browse");
    await click("#timeline");
    assert.equal(await p.locator(".timeline time").count(), 0);
    await p.keyboard.press("Escape");
    await click("#back");
    await p.waitForSelector("#party");
    await click("#skip");
    await click("#letter article button");
    await p.waitForSelector("#end");
    assert.equal(await p.locator("#steps button").count(), 5);
    await p.evaluate(() => {
      for (let i = 0; i < 10; i++) {
        document.querySelector("#steps button:nth-child(3)").click();
        document.querySelector("#steps button:last-child").click();
      }
    });
    assert.equal(await p.locator("main>section:visible").count(), 1);
    assert.deepEqual(errors, []);
    console.log("Offline opening, album and letter OK");
  } finally {
    await browser.close();
  }
})();
