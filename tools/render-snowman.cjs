const { chromium } = require("playwright-core");
const fs = require("node:fs");
async function render() {
  const source = require("esbuild").buildSync({
    entryPoints: ["tools/snowman.js"],
    bundle: true,
    write: false,
  }).outputFiles[0].text;
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: source });
    for (const file of ["snow", "mittens"]) {
      const png = await page.evaluate(
        (front) => window.renderLayer(front),
        file === "mittens",
      );
      fs.writeFileSync("assets/" + file + ".png", Buffer.from(png, "base64"));
    }
  } finally {
    await browser.close();
  }
}
render();
