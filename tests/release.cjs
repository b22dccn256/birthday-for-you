const { chromium } = require("playwright-core");
const { file, demo, results } = require("./target.cjs");
const assert = require("node:assert/strict"),
  fs = require("node:fs");
const http = require("node:http");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  let server;
  try {
    let url = require("node:url").pathToFileURL(file).href;
    if (demo) {
      const bytes = fs.readFileSync(file);
      server = http.createServer((req, res) => {
        if (req.url !== "/") {
          res.writeHead(404);
          res.end();
          return;
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(bytes);
      });
      await new Promise((resolve, reject) =>
        server.once("error", reject).listen(0, "127.0.0.1", resolve),
      );
      url = "http://127.0.0.1:" + server.address().port + "/";
    }
    const errors = [],
      report = [];
    for (const minimal of [false, true]) {
      const p = await browser.newPage({
        viewport: { width: 360, height: 740 },
        offline: !demo,
        reducedMotion: minimal ? "reduce" : "no-preference",
      });
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript((minimal) => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, ...args) {
          if (minimal || name.startsWith("webgl")) return null;
          return original.call(this, name, ...args);
        };
        const timers = new Set(),
          frames = new Set();
        const timeout = window.setTimeout,
          clear = window.clearTimeout,
          raf = window.requestAnimationFrame,
          cancel = window.cancelAnimationFrame;
        window.setTimeout = (fn, delay, ...args) => {
          const id = timeout(() => {
            timers.delete(id);
            fn(...args);
          }, delay);
          timers.add(id);
          return id;
        };
        window.clearTimeout = (id) => {
          timers.delete(id);
          clear(id);
        };
        window.requestAnimationFrame = (fn) => {
          const id = raf((t) => {
            frames.delete(id);
            fn(t);
          });
          frames.add(id);
          return id;
        };
        window.cancelAnimationFrame = (id) => {
          frames.delete(id);
          cancel(id);
        };
        let audio = 0;
        if (minimal) window.AudioContext = undefined;
        else
          window.AudioContext = class extends AudioContext {
            constructor() {
              super();
              audio++;
            }
          };
        window.stats = () => ({
          frames: frames.size,
          timers: timers.size,
          audio,
        });
        document.addEventListener(
          "click",
          (e) => {
            if (e.target.closest("#intro button") && !window.openedAt)
              window.openedAt = Math.round(performance.now());
          },
          true,
        );
      }, minimal);
      await p.goto(url);
      await p.locator("#intro button").click();
      await p.waitForSelector("#album");
      if (!minimal) {
        await p.locator("#music").click();
        await p.waitForSelector('#music[aria-pressed="true"]');
        await p.locator("#music").click();
        await p.waitForSelector('#music[aria-pressed="false"]');
      }
      const result = await p.evaluate(async () => {
        const click = (s) => document.querySelector(s).click();
        const step = (id) => click('#steps button[aria-label="' + id + '"]');
        const settle = async () => {
          for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        };
        await settle();
        const before = window.stats();
        for (let i = 0; i < 10; i++) {
          step("Bánh kem");
          click("#blow");
          step("Lá thư");
          click("#seal");
          step("Mở quà");
          click("#box");
          step("Cực quang");
          await settle();
          step("Album");
          await settle();
        }
        return {
          firstClickMs: window.openedAt,
          before,
          after: window.stats(),
          active: document.body.dataset.step,
        };
      });
      console.log({ minimal, ...result });
      assert.equal(result.active, "album");
      assert.equal(result.after.audio, minimal ? 0 : 1);
      assert.equal(result.after.timers, 0);
      assert.equal(result.after.frames, result.before.frames);
      assert(result.firstClickMs > 0);
      await p.locator("#skip").click();
      await p.waitForSelector("#letter article");
      await p.locator("#letter article button").click();
      await p.locator("#present [data-to]").click();
      await p.locator("#end [data-to]").click();
      await p.waitForSelector("#intro");
      assert.deepEqual(errors, []);
      report.push({ minimal, ...result });
      await p.close();
    }
    fs.mkdirSync(results, { recursive: true });
    fs.writeFileSync(results + "release.json", JSON.stringify(report, null, 2));
  } finally {
    server?.close();
    await browser.close();
  }
})();
