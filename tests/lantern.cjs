const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const { file, results } = require("./target.cjs");
const { render } = require("../build.cjs");
const sample = require("../cards/demo/card.json");
const path = require("node:url").pathToFileURL;
const dir = results + "lantern/";
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(
  dir + "off.html",
  render({ ...sample, lantern: false, closing: "<b>\nLời kết" }, "cards/demo"),
);
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const [width, height, reduce] of [
      [360, 740, true],
      [844, 390, true],
      [1280, 800, false],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        offline: true,
        reducedMotion: reduce ? "reduce" : "no-preference",
      });
      p.setDefaultTimeout(10000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (/^https?:/.test(r.url())) errors.push(r.url());
      });
      await p.goto(path(file).href);
      const click = (s) => p.locator(s).click();
      await click("#intro button");
      await click("#steps button:last-child");
      if (!reduce) await p.waitForTimeout(2100);
      await p.screenshot({ path: dir + width + "-end.png" });
      await click("#make-wish");
      assert(await p.locator("#release").isDisabled());
      const type = async (text) =>
        p.evaluate((value) => {
          const input = document.querySelector("#wish-text");
          input.value = value;
          input.dispatchEvent(new Event("input"));
        }, text);
      await type("  ");
      assert(await p.locator("#release").isDisabled());
      await type("Một điều riêng tư");
      await p.keyboard.press("Escape");
      await p.waitForSelector("#lantern:not([open])", { state: "attached" });
      assert(
        await p.evaluate(
          () =>
            document.activeElement.id === "make-wish" &&
            document.querySelector("#wish-text").value === "",
        ),
      );
      await click("#make-wish");
      await p.screenshot({ path: dir + width + "-write.png" });
      assert(
        await p.evaluate(() => {
          const d = document.querySelector("#lantern");
          return (
            d.scrollWidth <= d.clientWidth + 1 &&
            document.querySelector("#release").getBoundingClientRect().bottom <=
              innerHeight
          );
        }),
      );
      await type("Lời ước <b>chỉ mình biết</b>");
      await click("#release");
      assert(
        await p.evaluate(
          () =>
            !document.querySelector("#wish-text").value &&
            !document.documentElement.outerHTML.includes("chỉ mình biết"),
        ),
      );
      await p.waitForSelector("#wish-result button");
      assert(!(await p.isVisible("#make-wish")));
      if (!reduce) await p.waitForTimeout(2450);
      await p.screenshot({ path: dir + width + "-light.png" });
      if (!reduce) await p.waitForSelector("#lantern.landed");
      else
        assert(
          await p.evaluate(
            () =>
              document.querySelector("#lantern .paper").getAnimations()
                .length === 0,
          ),
        );
      await click("#wish-done");
      await click("#make-wish");
      await click("#wish-cancel");
      await click("#end [data-to]");
      await p.waitForSelector("#intro");
      await p.goto(path(dir + "off.html").href);
      await click("#intro button");
      await click("#steps button:last-child");
      assert(!(await p.isVisible("#make-wish")));
      assert.equal(await p.locator("#end p").textContent(), "<b>Lời kết");
      await click("#end [data-to]");
      assert.deepEqual(errors, []);
      console.log("Lantern OK", width, height);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
