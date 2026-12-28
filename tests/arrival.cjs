const { file, results } = require("./target.cjs");
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const dir = results + "arrival";
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const report = { chrome: browser.version(), runs: [] };
  try {
    for (const [width, height, mode] of [
      [1280, 800, "live"],
      [390, 844, "live"],
      [360, 740, "live"],
      [430, 932, "live"],
      [768, 1024, "live"],
      [1920, 1080, "live"],
      [844, 390, "live"],
      [390, 844, "static"],
      [1280, 800, "noGL"],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: width < 500 ? 2 : 1,
        offline: true,
        reducedMotion: mode === "static" ? "reduce" : "no-preference",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 160));
      });
      p.on("request", (r) => {
        if (/^https?:/.test(r.url())) errors.push("network");
      });
      p.setDefaultTimeout(6000);
      if (mode === "noGL")
        await p.addInitScript(() => {
          const orig = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (k, ...args) {
            return k.startsWith("webgl") ? null : orig.call(this, k, ...args);
          };
        });
      await p.addInitScript(() => {
        window.drawTimes = [];
        const proto = window.WebGL2RenderingContext?.prototype;
        if (proto) {
          const draw = proto.drawArrays;
          proto.drawArrays = function (...args) {
            if (this.canvas.id === "jewel")
              window.drawTimes.push(performance.now());
            return draw.apply(this, args);
          };
        }
      });
      await p.goto(require("url").pathToFileURL(file).href);
      await p.evaluate(() => document.fonts.ready);
      const metrics = await p.evaluate(async (measure) => {
        const button = document.querySelector("#intro button"),
          title = document.querySelector("#intro h1"),
          jewel = document.querySelector("#jewel");
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return [r.left, r.top, r.right, r.bottom].map(Math.round);
        };
        const net = performance.getEntriesByType("navigation")[0];
        const time = performance.now();
        let frames = 0,
          span = 0;
        if (measure)
          await new Promise((done) => {
            const tick = (t) => {
              if (t >= time) {
                frames++;
                span = t - time;
              }
              if (span < 3100) requestAnimationFrame(tick);
              else done();
            };
            requestAnimationFrame(tick);
          });
        else await new Promise((done) => setTimeout(done, 1900));
        return {
          load: Math.round(net.loadEventEnd),
          firstGL: Math.round(window.drawTimes[0] || 0),
          crystalFps:
            window.drawTimes.length > 1
              ? +(
                  ((window.drawTimes.length - 1) * 1000) /
                  (window.drawTimes.at(-1) - window.drawTimes[0])
                ).toFixed(1)
              : null,
          fcp: Math.round(
            performance.getEntriesByName("first-contentful-paint")[0]
              ?.startTime,
          ),
          fps: frames ? +((frames * 1000) / span).toFixed(1) : null,
          cta: rect(button),
          title: rect(title),
          jewel: rect(jewel),
          rendered: jewel.classList.contains("rendered"),
          fallback: getComputedStyle(
            jewel.parentElement,
          ).backgroundImage.startsWith('url("data:image/png'),
          headingFont: document.fonts.check(
            'italic 500 60px "Cormorant Garamond"',
            title.textContent,
          ),
          overflow: document.documentElement.scrollWidth - innerWidth,
          buttons: [...document.querySelectorAll("a,button")].filter(
            (x) => x.getClientRects().length,
          ).length,
        };
      }, mode === "live");
      console.log(width, mode, metrics.fps, metrics.load, metrics.cta, errors);
      await p.screenshot({ path: dir + "/" + width + "-" + mode + ".png" });
      assert.equal(metrics.overflow, 0);
      assert(metrics.cta[3] <= height && metrics.cta[3] - metrics.cta[1] >= 44);
      assert(metrics.title[0] >= 0 && metrics.title[2] <= width);
      assert.equal(metrics.buttons, 1);
      assert.equal(metrics.rendered, mode === "live");
      assert.equal(metrics.fallback, mode !== "live");
      assert(metrics.headingFont);
      await p.click("#intro button");
      await p.waitForSelector("#album");
      if (width === 1280 && mode === "live") {
        for (let i = 0; i < 4; i++) {
          await p.click("#back");
          await p.waitForSelector("#jewel.rendered");
          await p.click("#intro button");
        }
        assert.equal(await p.locator("#jewel").count(), 1);
        assert.equal(await p.locator("#jewel.rendered").count(), 0);
      }
      assert.deepEqual(errors, []);
      report.runs.push({ width, height, mode, ...metrics, errors });
      fs.writeFileSync(dir + "/report.json", JSON.stringify(report, null, 2));
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
