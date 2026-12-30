const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const file = "dist/demo/index.html";
    const reference = process.argv[2];
    const files = reference ? [reference, file] : [file];
    const timings = new Map(files.map((path) => [path, []]));
    // Balance first/second order and exclude new renderer process startup.
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 390, height: 844 },
    });
    await page.addInitScript(() => {
      window.opening = new Promise((resolve, reject) =>
        document.addEventListener("DOMContentLoaded", () =>
          requestAnimationFrame(() => {
            const button = document.querySelector("#intro button");
            if (!button?.onclick || !button.offsetWidth)
              return reject(Error("Missing intro action"));
            resolve(Math.round(performance.now()));
          }),
        ),
      );
    });
    for (let i = -1; i < 6; i++) {
      for (const path of i % 2 ? [...files].reverse() : files) {
        const openings = timings.get(path);
        await page.goto(pathToFileURL(path).href, {
          waitUntil: "domcontentloaded",
        });
        const ms = await page.evaluate(() => window.opening);
        if (i >= 0) openings.push(ms);
      }
    }
    console.log(
      "Studio bytes",
      fs.statSync("dist/studio-demo/index.html").size,
    );
    for (const [file, openings] of timings)
      console.log({
        file,
        browser: browser.version(),
        openings,
        medianMs: median(openings),
        htmlBytes: fs.statSync(file).size,
      });
    await page.goto(pathToFileURL(file).href);
    await page.click("#intro button");
    await page.click("#quality");
    for (const [step, canvas] of [
      [3, "cake"],
      [5, "cube"],
    ]) {
      await page.click("#steps button:nth-child(" + step + ")");
      await page.waitForSelector(
        canvas === "cake" ? "body.ready #cake" : "#box.real",
      );
      // Record actual WebGL draws instead of the browser's refresh rate.
      const durations = await page.evaluate(async (id) => {
        const proto = WebGL2RenderingContext.prototype;
        const original = proto.clear;
        const samples = [];
        let stamp = 0;
        function update(time) {
          stamp = time;
          frame = requestAnimationFrame(update);
        }
        let frame = requestAnimationFrame(update);
        proto.clear = function (...args) {
          if (this.canvas.id === id && stamp && stamp !== samples.at(-1))
            samples.push(stamp);
          return original.apply(this, args);
        };
        await new Promise((resolve) => setTimeout(resolve, 2500));
        cancelAnimationFrame(frame);
        proto.clear = original;
        return samples.slice(1).map((value, i) => value - samples[i]);
      }, canvas);
      if (!durations.length) throw Error("No WebGL samples for " + canvas);
      console.log(canvas, {
        samples: durations.length,
        medianFrameMs: +median(durations).toFixed(2),
        medianFps: +(1000 / median(durations)).toFixed(1),
      });
    }
  } finally {
    await browser.close();
  }
})();
