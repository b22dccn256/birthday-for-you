const { file, results, demo } = require("./target.cjs");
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
      p.setDefaultTimeout(10000);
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
        require("url").pathToFileURL(require("path").resolve(file)).href,
      );
      const click = (s) => p.locator(s).click();
      if (!demo && width === 1280) {
        const { recipient, date } = require("../private/card.json");
        const [year, month, day] = date.split("-");
        const content = (selector) =>
          p.evaluate(
            (s) => document.querySelector(s).textContent.trim(),
            selector,
          );
        for (const section of ["intro", "party"]) {
          assert.strictEqual(
            await content("#" + section + " .date"),
            [day, month, year].join(" · "),
          );
          assert((await content("#" + section + " h1")).includes(recipient));
        }
        assert.strictEqual(
          await content("#ticket .date"),
          "Phiếu quà tặng · " + day + "/" + month,
        );
        assert.strictEqual(await content("#letter h2"), recipient + " ơi,");
        assert.strictEqual(await content("#end h1"), recipient + " ơi,");
      }
      async function shot(name) {
        if (!fallback) {
          await p.waitForTimeout(
            name === "intro" ? 2450 : name === "final" ? 2400 : 850,
          );
          await p.screenshot({
            path: results + width + "-" + name + ".png",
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
      await click("#browse");
      await shot("grid");
      await click(".previews button:last-child");
      await click("#next");
      await click(".print:nth-child(2)");
      await click("#zoom button");
      await click(".card");
      assert(
        await p.evaluate(
          () =>
            document.querySelector("#zoom").open &&
            document.querySelector("#zoom img").src ===
              document.querySelector(".card img").src,
        ),
      );
      await p.keyboard.press("Escape");
      await click("#secret");
      await click("#orb");
      const dl = p.waitForEvent("download");
      await click("#save");
      const download = await dl;
      const png = require("node:fs").readFileSync(await download.path());
      assert.equal(png.toString("ascii", 1, 4), "PNG");
      assert.deepEqual(
        [png.readUInt32BE(16), png.readUInt32BE(20)],
        [1080, 1350],
      );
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
      if (!fallback) {
        // Check both conditions in the same frame, before the letter appears.
        await p.waitForFunction(
          () =>
            document.body.dataset.extinguished === "3" &&
            document.querySelector("#party").getClientRects().length > 0,
        );
        await p.screenshot({
          path: results + width + "-moonlight.png",
        });
      }
      await p.waitForSelector("#seal");
      await shot("seal");
      await click("#seal");
      await p.waitForSelector("#letter article");
      await shot("letter");
      await click("#letter article button");
      await shot("gift");
      assert.equal(await p.locator("#box.real").count(), fallback ? 0 : 1);
      await click("#box");
      await click("#again");
      await shot("ticket");
      await click("#present [data-to]");
      await shot("final");
      await click("#end [data-to]");
      await click("#intro button");
      await click("#skip");
      await p.waitForSelector("#letter article");
      await click("#back");
      const states = ["true", "false"];
      await click("#music");
      await p.waitForFunction(
        (expected) =>
          document.querySelector("#music").getAttribute("aria-pressed") ===
          expected,
        states.shift(),
      );
      await click("#music");
      await p.waitForFunction(
        (expected) =>
          document.querySelector("#music").getAttribute("aria-pressed") ===
          expected,
        states.shift(),
      );
      assert(!errors.length);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
