const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 1366, height: 768 },
    });
    page.setDefaultTimeout(15000);
    const failures = [];
    page.on("pageerror", (e) => failures.push(e.message));
    const key = (k) => page.keyboard.press(k);
    const focused = (s) =>
      page.waitForFunction((s) => document.activeElement.matches(s), s);
    async function download(action) {
      const download = page.waitForEvent("download");
      await action();
      return JSON.parse(
        require("node:fs").readFileSync(await (await download).path(), "utf8"),
      );
    }
    const click = (s) => page.click(s);
    async function audit(label) {
      if (!(await page.evaluate(() => Boolean(window.axe))))
        await page.addScriptTag({
          path: require.resolve("axe-core/axe.min.js"),
        });
      const problems = await page.evaluate(async () => {
        const results = await axe.run(document, {
          iframes: false,
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        });
        return results.violations.map((rule) => [
          rule.id,
          rule.nodes.map((n) => n.target.join(" ")).slice(0, 3),
          rule.nodes[0].failureSummary,
        ]);
      });
      console.log(label, problems.length);
      for (const issue of problems) {
        console.error(JSON.stringify(issue));
        failures.push([label, issue[0]]);
      }
    }
    await page.goto(pathToFileURL("dist/studio-demo/index.html").href);
    await page.waitForSelector(".tile");
    await audit("home");
    await page.focus("#choose");
    await key("Enter");
    await audit("gallery");
    const art = '[data-template="sakura@1"] .art';
    await page.focus(art);
    await key("Enter");
    await focused('#popup button[aria-label="Đóng"]');
    await key("Escape");
    await focused(art);
    await page.waitForSelector("#popup iframe", { state: "detached" });
    await key("Enter");
    await audit("detail");
    await click("#popup .primary");
    await audit("create");
    await page.locator(".new-card input").first().fill("Đông");
    await page.fill(".new-card input[type=date]", "2000-12-24");
    await click(".new-card .primary");
    await focused("#panel h1");
    await audit("photos");
    await click("#step-next");
    await audit("letter");
    await click("#step-next");
    await audit("summary");
    await click("#advanced");
    await audit("editor");
    await focused("#panel h1");
    await key("Tab");
    await focused("#panel input");
    const saved = await download(() => key("Control+s"));
    assert.equal(saved.recipient, "Đông");
    await page.focus("#show-preview");
    await key("Enter");
    await focused("#expand");
    await key("Escape");
    await focused("#show-preview");
    await click("#light");
    assert.match(
      await page.locator("#light").ariaSnapshot(),
      /Chất lượng · Nhẹ/,
    );
    await click("#export");
    await page.waitForSelector("#confirm-export:enabled");
    assert.deepEqual(await download(() => click("#review-backup")), saved);
    assert.match(
      await page.locator("#review").ariaSnapshot(),
      /Kiểm tra trước khi gửi/,
    );
    await audit("review");
    await key("Escape");
    await focused("#export");
    await page.setViewportSize({ width: 390, height: 844 });
    await audit("mobile");
    await page.focus("#extra-tabs");
    await key("Enter");
    await focused("[data-tab=gifts]");
    await key("Escape");
    await focused("#extra-tabs");
    await key("Enter");
    await key("Tab");
    await key("Tab");
    await focused("[data-tab=flow]");
    await key("Enter");
    await audit("flow");
    await click("#home");
    await page.waitForSelector(".project");
    await audit("projects");
    await focused("#choose");
    await click(".project .favorite");
    await focused(".project .favorite");
    await click(".project .more");
    await audit("manage");
    await key("Escape");
    await page.goto(pathToFileURL("dist/demo/index.html").href);
    await audit("recipient");
    await click("#intro button");
    await page.waitForSelector("body[data-step=album]");
    await audit("recipient album");
    await click("#go");
    await page.waitForSelector("body[data-step=party]");
    await audit("recipient party");
    await click("#blow");
    await click("#seal");
    await page.waitForSelector("#letter article button");
    await audit("recipient letter");
    await click("#letter article button");
    await click("#box");
    await page.waitForSelector("#ticket");
    await audit("recipient gift");
    await click("#present [data-to]");
    await page.waitForSelector("body[data-step=end]");
    await audit("recipient ending");
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
