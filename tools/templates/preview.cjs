const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const baseline = require("../../tests/templates/baseline.json");
const sizes = [
  [390, 844],
  [1366, 768],
  [360, 800],
  [412, 915],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];
async function inspect(t, dir, command) {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    const p = await b.newPage({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 390, height: 844 },
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const url = pathToFileURL(dir + "/index.html").href;
    const report = {
      template: t.id,
      version: t.version,
      bytes: fs.statSync(dir + "/index.html").size,
      browser: b.version(),
    };
    const base = baseline[t.id + "@" + t.version];
    if (base && report.bytes > base.bytes * 1.1)
      console.warn("HTML tăng hơn 10% so với 2.5", t.id);
    const load = async () => {
      await p.goto(url, { waitUntil: "domcontentloaded" });
      await p.waitForSelector("#intro button");
      return p.evaluate(() => Math.round(performance.now()));
    };
    await load();
    if (command === "benchmark" || command === "check-all") {
      const times = [];
      for (let i = 0; i < 5; i++) times.push(await load());
      report.medianMs = times.sort((a, b) => a - b)[2];
      fs.writeFileSync(
        dir + "/benchmark.json",
        JSON.stringify(report, null, 2),
      );
      console.log(report);
    }
    if (command === "benchmark") return;
    if (command === "preview" || command === "check-all") {
      for (const [name, width, height] of [
        ["desktop", 1366, 768],
        ["mobile", 390, 844],
        ["thumbnail", 360, 480],
      ]) {
        await p.setViewportSize({ width, height });
        await p.evaluate(() => document.fonts.ready);
        const buffer = await p.screenshot({
          path: dir + "/" + name + ".jpg",
          type: "jpeg",
          quality: 84,
        });
        if (name === "thumbnail" && buffer.length > 150000)
          console.warn("Thumbnail >150KB", t.id);
      }
    }
    if (command !== "preview") {
      const html = fs.readFileSync(dir + "/index.html", "utf8");
      const { files } = require("../../src/template-engine/registry.cjs");
      const used = new Set([
        ...Object.values(t.backgrounds),
        ...(t.sample.chapters.includes("album")
          ? t.sample.memories.map((m) => m.file)
          : []),
      ]);
      const expected = new Set(
        [...used].map((name) => fs.readFileSync(files.get(name), "base64")),
      );
      for (const data of expected) assert(html.includes(data), "Missing image");
      for (const [name, path] of files) {
        if (used.has(name)) continue;
        const data = fs.readFileSync(path, "base64");
        if (!expected.has(data))
          assert(!html.includes(data), "Unexpected asset " + name);
      }
      await p.evaluate(async () => {
        const urls = new Set(
          ["#dawn", "#sky"].map(
            (id) =>
              getComputedStyle(document.querySelector(id), "::before")
                .backgroundImage,
          ),
        );
        for (const url of urls) {
          const image = new Image();
          image.src = url.slice(5, -2);
          await image.decode();
        }
      });
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        const chapters = t.sample.chapters;
        for (const [i, scene] of chapters.entries()) {
          await p
            .locator("#steps button")
            .nth(i)
            .evaluate((el) => el.click());
          await p.waitForSelector("body[data-step=" + scene + "]");
          if (scene === "letter") await p.click("#seal");
          if (scene === "present") await p.click("#box");
          if (scene === "letter" || scene === "present")
            await p.waitForSelector(
              scene === "letter" ? "#letter article" : "#ticket",
            );
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            t.id + " " + scene + " width " + width,
          );
          if (width === 390)
            await p.screenshot({
              path:
                "test-results/templates/" +
                t.id +
                "/v" +
                t.version +
                "/" +
                scene +
                ".png",
              fullPage: true,
            });
        }
      }
      console.log(
        t.id,
        "offline ·",
        sizes.length,
        "viewports ·",
        t.sample.chapters.length,
        "chapters",
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
module.exports = { inspect };
