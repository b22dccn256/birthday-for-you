const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ offline: true, reducedMotion: "reduce" });
    await p.goto(pathToFileURL("dist/studio-demo/index.html").href + "#editor");
    const sizes = await p
      .locator(".swatch")
      .evaluateAll((nodes) =>
        nodes.map((n) => Math.floor(n.src.split(",")[1].length * 0.75)),
      );
    assert(sizes.length >= 4);
    console.log("Largest thumbnail in bytes", Math.max(...sizes));
    if (Math.max(...sizes) > 150000)
      console.warn("Review thumbnail size above 150 KB");
    await p.frameLocator("iframe").locator("#intro button").waitFor();
    const result = await p.evaluate(async () => {
      const field = document.querySelector("#panel input"),
        frame = document.querySelector("#stage iframe");
      const input = [],
        updates = [];
      for (let i = 0; i < 3; i++) {
        const ready = new Promise((resolve) => {
          const observer = new MutationObserver(() => {
            observer.disconnect();
            resolve(performance.now());
          });
          observer.observe(frame, {
            attributes: true,
            attributeFilter: ["srcdoc"],
          });
        });
        let start;
        for (const char of "Sinh nhật") {
          field.value += char;
          start = performance.now();
          field.dispatchEvent(new Event("input", { bubbles: true }));
          input.push(performance.now() - start);
        }
        updates.push((await ready) - start);
        await new Promise((resolve) =>
          frame.addEventListener("load", resolve, { once: true }),
        );
      }
      return { input, updates };
    });
    assert.equal(await p.locator("iframe").count(), 1);
    console.log(
      "Max synchronous input ms",
      Math.max(...result.input).toFixed(1),
      "preview srcdoc after input ms",
      result.updates.map(Math.round),
    );
    if (
      Math.max(...result.input) > 100 ||
      result.updates.some((n) => n < 200 || n > 400)
    )
      console.warn("Studio timing outside target on this host");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
