const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

// Fixed synthetic images keep the benchmark reproducible without customer data.
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 360, height: 740 },
      reducedMotion: "reduce",
    });
    await page.goto(
      pathToFileURL("dist/studio-demo/index.html").href + "#editor",
    );
    const photos = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 2400;
      canvas.height = 1600;
      const ctx = canvas.getContext("2d");
      return Array.from({ length: 10 }, (_, i) => {
        const grad = ctx.createLinearGradient(0, 0, 2400, 1600);
        grad.addColorStop(0, "hsl(" + i * 30 + " 62% 40%)");
        grad.addColorStop(1, "#eee");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 2400, 1600);
        ctx.fillStyle = "#fff";
        ctx.font = "130px sans-serif";
        ctx.fillText("Studio " + i, 300, 600);
        for (let j = 0; j < 6000; j++)
          ctx.fillRect((j * 71) % 2399, (j * 97 + i * 51) % 1597, 4, 4);
        return canvas.toDataURL("image/jpeg", 0.98);
      });
    });
    const card = {
      ...require("../cards/demo/card.json"),
      assets: {},
      recipient: "Ten photos",
    };
    card.memories = photos.map((data, i) => {
      const file = "photos/test" + i + ".jpg";
      card.assets[file] = data;
      return { id: "id" + i, file, alt: "Sample " + i };
    });
    await page.locator("#file").setInputFiles({
      name: "ten.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(card)),
    });
    await page.waitForFunction(
      () => document.querySelector("#panel input").value === "Ten photos",
    );
    await page.click("#export");
    await page.waitForSelector("#confirm-export:enabled");
    const optimized = await page.textContent("#review-size");
    console.log(browser.version(), optimized);
    assert(optimized.includes("10 ảnh"));
    const download = page.waitForEvent("download");
    await page.click("#confirm-export");
    await (await download).saveAs("test-results/media/ten.html");
    await page.click("#export");
    await page.waitForSelector("#confirm-export:enabled");
    assert.equal(await page.textContent("#review-warning"), "");
    assert(
      await page
        .locator("#review")
        .evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth),
    );
    await page.uncheck("#optimize");
    await page.waitForSelector("#confirm-export:enabled");
    const original = await page.textContent("#review-size");
    console.log("Original", original);
    const size = (label) => Number(label.match(/([\d.]+) MB/)[1]);
    assert(size(optimized) < size(original));
    if (size(original) > 15)
      assert.match(await page.textContent("#review-warning"), /15 MB/);
  } finally {
    await browser.close();
  }
})();
