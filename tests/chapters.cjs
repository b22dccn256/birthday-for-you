const { file, count, results } = require("./target.cjs");
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const dir = results + "chapters";
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const results = {
    chrome: browser.version(),
    bytes: fs.statSync(file).size,
    runs: [],
  };
  try {
    for (const [width, height] of [
      [360, 740],
      [430, 932],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
      [844, 390],
      [1280, 800],
      [390, 844],
    ]) {
      const live = width === 1280 || width === 390;
      const p = await browser.newPage({
        offline: true,
        viewport: { width, height },
        reducedMotion: live ? "no-preference" : "reduce",
      });
      p.setDefaultTimeout(10000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (/^https?:/.test(r.url())) errors.push("external request");
      });
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 140));
      });
      if (live)
        await p.addInitScript(() => {
          // Count animation timestamps with GL work, including multiple passes only once.
          const request = window.requestAnimationFrame.bind(window);
          let stamp = 0;
          window.requestAnimationFrame = (callback) =>
            request((t) => {
              stamp = t;
              callback(t);
            });
          window.samples = {};
          const proto = WebGL2RenderingContext.prototype;
          const clear = proto.clear;
          proto.clear = function (...args) {
            const key = this.canvas.id;
            if (key === "cake" || key === "cube")
              (window.samples[key] ??= new Set()).add(stamp);
            return clear.apply(this, args);
          };
        });
      await p.goto(require("node:url").pathToFileURL(file).href);
      await p.evaluate(() => document.fonts.ready);
      const click = (s) => p.locator(s).click();
      const run = { width, height, live, scenes: [], errors };
      results.runs.push(run);
      await click("#intro button");
      async function check(scene, selector) {
        await p.waitForSelector(selector);
        if (live) await p.waitForTimeout(1000);
        const stats = await p.evaluate(
          async ({ selector, live }) => {
            const b = document.querySelector(selector).getBoundingClientRect();
            const stats = {
              page: [
                document.documentElement.scrollWidth,
                document.documentElement.scrollHeight,
              ],
              button: [b.x, b.y, b.right, b.bottom].map(Math.round),
            };
            if (live) {
              const frames = [];
              window.samples = {};
              await new Promise((resolve) => {
                function tick(t) {
                  frames.push(t);
                  if (t - frames[0] < 1600) requestAnimationFrame(tick);
                  else resolve();
                }
                requestAnimationFrame(tick);
              });
              for (const [key, times] of Object.entries(window.samples)) {
                const t = Array.from(times);
                if (t.length > 1)
                  stats[key + "Hz"] = +(
                    ((t.length - 1) * 1000) /
                    (t.at(-1) - t[0])
                  ).toFixed(1);
              }
              stats.rafHz = +(
                ((frames.length - 1) * 1000) /
                (frames.at(-1) - frames[0])
              ).toFixed(1);
            }
            return stats;
          },
          { selector, live },
        );
        run.scenes.push({ scene, ...stats });
        if (!live)
          await p.screenshot({
            path: dir + "/" + width + "-" + scene + ".png",
            fullPage: true,
          });
        assert(stats.page[0] <= width + 1, scene + " overflows at " + width);
        assert(stats.button[0] >= 0 && stats.button[2] <= width, scene);
        if (height >= 740)
          assert(
            stats.button[3] <= height,
            scene + " below viewport at " + width,
          );
      }
      await check("album", "#go");
      const held = await p.evaluate(async () => {
        const card = document.querySelector(".card");
        const label = card.querySelector("strong");
        const photo = card.querySelector("img");
        await Promise.all(
          [...document.querySelectorAll(".figure img")].map((im) =>
            im.decode(),
          ),
        );
        return {
          width: photo.clientWidth,
          height: photo.clientHeight,
          figure: document.querySelector(".figure").clientWidth,
          captionFits: label.scrollWidth <= label.clientWidth + 1,
          buttonClear:
            card.getBoundingClientRect().bottom <
            document.querySelector("#go").getBoundingClientRect().top,
        };
      });
      assert(
        held.width > held.figure * 0.54 && held.height > held.figure * 0.4,
      );
      assert(held.captionFits && held.buttonClear);
      run.heldPhoto = held;
      if (width === 360 || width === 1280) {
        const total = String(count).padStart(2, "0");
        for (let j = 0; j < count; j++) {
          const state = await p.evaluate(async () => {
            const im = document.querySelector(".print:nth-child(2) img");
            await im.decode();
            const caption = document.querySelector(".print span");
            return [
              im.src === document.querySelector(".card img").src &&
                im.src === document.querySelector("#orb img").src,
              document.querySelector("output").value,
              caption.scrollWidth - caption.clientWidth,
              caption.scrollHeight - caption.clientHeight,
            ];
          });
          assert(state[0]);
          assert.equal(
            state[1],
            String(j + 1).padStart(2, "0") + " / " + total,
          );
          if (state[2] > 1 || state[3] > 1)
            console.log("Caption", width, state);
          await p.locator("#deck").press("ArrowRight");
        }

        await click("#browse");
        assert.equal(await p.locator(".previews button").count(), count);
        await click(".previews button:last-child");
        assert.equal(
          await p.locator("output").textContent(),
          total + " / " + total,
        );
        await click("#next");
        assert.equal(await p.locator("output").textContent(), "01 / " + total);
        await click("#secret");
        await p.screenshot({ path: dir + "/" + width + "-globe.png" });
        await p.keyboard.press("Escape");
        await p.locator("#files").setInputFiles("assets/lake.jpg");
        await p.waitForFunction(
          () => document.querySelector("output").value === "01 / 01",
        );
        assert(await p.locator("#next").isDisabled());
      }
      await click("#go");
      await check("cake", "#blow");
      await p.locator("#cake").press("ArrowLeft");
      await click("#steps button:nth-child(4)");
      await check("seal", "#seal");
      await click("#seal");
      await check("letter", "#letter article button");
      await click("#letter article button");
      await check("gift", "#box");
      assert(await p.locator("#box.real").count());
      await click("#box");
      await check("ticket", "#again");
      const prev = await p.locator("#ticket h2").textContent();
      await click("#again");
      assert.notEqual(await p.locator("#ticket h2").textContent(), prev);
      await click("#present [data-to]");
      await check("final", "#end [data-to]");
      console.log(
        width,
        run.scenes
          .map(
            (s) => s.scene + " " + s.page[1] + (s.rafHz ? " @" + s.rafHz : ""),
          )
          .join(" "),
        errors,
      );
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally {
    fs.writeFileSync(dir + "/report.json", JSON.stringify(results, null, 2));
    await browser.close();
  }
})();
