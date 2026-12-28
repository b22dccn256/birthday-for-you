const { chromium } = require("playwright-core"),
  assert = require("assert");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const width of [1280, 390, 360, 430]) {
      const fallback = width === 360 || width === 430;
      const p = await browser.newPage({
        viewport: { width, height: width === 1280 ? 800 : 844 },
        reducedMotion: fallback ? "reduce" : "no-preference",
        offline: true,
      });
      p.setDefaultTimeout(5500);
      const errors = [];
      p.on("pageerror", (e) => {
        console.log(e.message);
        errors.push(e);
      });
      if (fallback)
        await p.addInitScript(() => {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (k, ...a) {
            return k.startsWith("webgl") ? null : get.call(this, k, ...a);
          };
        });
      await p.goto(
        require("url").pathToFileURL(require("path").resolve("index.html"))
          .href,
      );
      const click = (s) => p.locator(s).click();
      async function shot(name) {
        if (!fallback) {
          await p.waitForTimeout(
            name === "intro" ? 2450 : name === "final" ? 2400 : 850,
          );
          await p.screenshot({
            path: "test-results/" + width + "-" + name + ".png",
            fullPage: true,
          });
        }
        let sizes = await p.evaluate(() => [
          document.body.scrollWidth,
          document.body.scrollHeight,
          document.body.dataset.step,
        ]);
        console.log(name, sizes);
        assert(sizes[0] <= width + 1);
      }
      await shot("intro");
      await click("#intro button");
      await shot("album");
      await click("#next");
      await click(".print:nth-child(2)");
      await click("#zoom button");
      await click("#secret");
      await click("#orb");
      const dl = p.waitForEvent("download");
      await click("#save");
      await dl;
      await click("#globe button:first-child");
      await click("#go");
      await shot("cake");
      assert.equal(
        await p
          .locator("body")
          .evaluate((el) => el.classList.contains("ready")),
        !fallback,
      );
      await click("#blow");
      await p.waitForSelector("#seal");
      await shot("seal");
      await click("#seal");
      await p.waitForSelector("#letter article");
      await shot("letter");
      await click("#letter article button");
      await shot("gift");
      await click("#box");
      await click("#again");
      await shot("ticket");
      await click("#present [data-to]");
      await shot("final");
      await click("#end button");
      await click("#skip");
      await p.waitForSelector("#letter article");
      await click("#back");
      await click("#music");
      await click("#music");
      assert(!errors.length);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
