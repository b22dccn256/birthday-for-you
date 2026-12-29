const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const { file, results } = require("./target.cjs"),
  { render } = require("../build.cjs"),
  sample = require("../cards/demo/card.json");
const dir = results + "puzzle/";
fs.mkdirSync(dir, { recursive: true });
const url = (f) => require("node:url").pathToFileURL(f).href;
for (const puzzle of [true, false]) {
  fs.writeFileSync(
    dir + puzzle + ".html",
    render(
      {
        ...sample,
        puzzle,
        surprise: puzzle ? "{recipient} <b>" : "",
        memories: sample.memories.slice(0, 1),
      },
      "cards/demo",
    ),
  );
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const [width, height] of [
      [360, 740],
      [844, 390],
      [1280, 800],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        reducedMotion: width === 1280 ? "no-preference" : "reduce",
        offline: true,
      });
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (/^https?:/.test(r.url())) errors.push(r.url());
      });
      const click = (s) => p.locator(s).click();
      const shot = (name) =>
        p.screenshot({ path: dir + width + "-" + name + ".png" });
      await p.goto(url(file));
      await click("#intro button");
      await click("#next");
      await shot("album");
      await click("#play-puzzle");
      assert.equal(await p.locator("#puzzle-board button").count(), 9);
      assert.match(await p.locator("#puzzle-progress").textContent(), /^3\/9/);
      assert(
        await p.evaluate(() =>
          [...document.querySelectorAll("#puzzle-board img")].every(
            (im) => im.src === document.querySelector(".card img").src,
          ),
        ),
      );
      await p.keyboard.press("Enter");
      await p.keyboard.press("ArrowRight");
      await shot("game");
      await p.keyboard.press("Enter");
      assert.match(await p.locator("#puzzle-progress").textContent(), /1 lượt/);
      await click("#peek");
      assert(await p.locator("#hint-piece").isDisabled());
      await click("#peek");
      await p.keyboard.press("Escape");
      await p.waitForSelector("#puzzle", { state: "hidden" });
      assert(
        await p.evaluate(() => document.activeElement.id === "play-puzzle"),
      );
      await click("#play-puzzle");
      for (let i = 0; i < 5; i++) await click("#hint-piece");
      await p.waitForSelector("#puzzle-prize");
      await shot("win");
      assert(
        await p.evaluate(() => {
          const b = document
            .querySelector("#puzzle-next")
            .getBoundingClientRect();
          return b.bottom <= innerHeight && b.left >= 0;
        }),
      );
      await click("#shuffle");
      const pieces = await p.evaluate(() =>
        [...document.querySelectorAll("#puzzle-board button")].map(
          (b) => +b.getAttribute("aria-label").split(" ").at(-1),
        ),
      );
      for (let i = 0; i < 9; i++) {
        const j = pieces.indexOf(i + 1);
        if (i === j) continue;
        await click("#puzzle-board button:nth-child(" + (i + 1) + ")");
        await click("#puzzle-board button:nth-child(" + (j + 1) + ")");
        [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
      }
      await click("#puzzle-next");
      await click("#secret");
      await click("#orb");
      await click("#orb");
      assert(!(await p.isVisible("#hidden-note")));
      await click("#orb");
      await p.waitForSelector("#hidden-note");
      await shot("globe");
      assert(
        await p.evaluate(
          () =>
            document.querySelector("#orb img").src ===
            document.querySelector(".card img").src,
        ),
      );
      const downloaded = p.waitForEvent("download");
      await click("#save");
      assert.equal(
        fs
          .readFileSync(await (await downloaded).path())
          .toString("ascii", 1, 4),
        "PNG",
      );
      await p.keyboard.press("Escape");
      await click("#go");
      await p.waitForSelector("#party");
      if (width === 360) {
        for (const enabled of [true, false]) {
          await p.goto(url(dir + enabled + ".html"));
          await click("#intro button");
          assert.equal(await p.isVisible("#play-puzzle"), enabled);
          await click("#secret");
          for (let i = 0; i < 3; i++) await click("#orb");
          assert.equal(await p.isVisible("#hidden-note"), enabled);
          if (enabled)
            assert.equal(
              await p.locator("#hidden-note").textContent(),
              "An <b>",
            );
          await p.keyboard.press("Escape");
          await click("#go");
          await p.waitForSelector("#party");
        }
      }
      assert.deepEqual(errors, []);
      await p.close();
      console.log("Puzzle and globe OK", width, height);
    }
  } finally {
    await browser.close();
  }
})();
