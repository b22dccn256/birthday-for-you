// Refresh the storefront artwork only from the versioned public demos.
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");
const sharp = require("sharp");
const { routes } = require("./routes.cjs");
const { inside } = require("../../src/template-engine/asset-resolver.cjs");

async function capture() {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
    });
    const dir = path.join(__dirname, "covers");
    fs.mkdirSync(dir, { recursive: true });
    for (const { type, theme, source } of routes().values()) {
      if (type !== "template") continue;
      const shot = async (label, width) => {
        const bytes = await sharp(await page.screenshot())
          .resize({ width })
          .webp({ quality: 86 })
          .toBuffer();
        fs.writeFileSync(
          path.join(
            dir,
            theme.id + "-v" + theme.version + "-" + label + ".webp",
          ),
          bytes,
        );
      };
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(pathToFileURL(inside("dist", source)).href);
      await page.waitForSelector("#intro button");
      await page.evaluate(() => document.fonts.ready);
      await shot("demo", 1080);
      // Keep the demo artwork, omit sample names and controls. Amber and
      // Winter share an ornament, so feature the party scene's cake for Amber.
      await page.setViewportSize({ width: 900, height: 700 });
      await page.addStyleTag({
        content: `
        #intro > :not(.jewel) {display:none}
        #intro .jewel {width:45svh; margin:0}
      `,
      });
      if (theme.id === "amber") {
        await page.evaluate(async () => {
          const cake = new Image();
          cake.src = document.querySelector("#party .backup").src;
          await cake.decode();
          cake.style.width = "100%";
          const jewel = document.querySelector("#intro .jewel");
          jewel.style.cssText = "width:58svh;background:none";
          jewel.replaceChildren(cake);
        });
      }
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      await shot("cover", 720);
    }
  } finally {
    await browser.close();
  }
}
capture().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
