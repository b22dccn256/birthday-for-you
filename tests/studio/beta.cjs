const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 1366, height: 820 },
    });
    const p = await context.newPage();
    const errors = [];
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const click = (s) => p.locator(s).click();
    const visible = (s) => p.waitForSelector(s);
    const count = async (n) =>
      p.waitForFunction(
        (n) => document.querySelectorAll("[data-template]").length === n,
        n,
      );
    const saved = () =>
      p.waitForFunction(() =>
        document
          .querySelector("#draft-status")
          .textContent.startsWith("Đã lưu"),
      );
    const download = async (s) => {
      const event = p.waitForEvent("download");
      await click(s);
      return fs.readFileSync(await (await event).path(), "utf8");
    };
    const fit = async (root, width, height) => {
      await p.setViewportSize({ width, height });
      await p.waitForFunction((selector) => {
        const frame = document.querySelector(selector);
        if (!frame) return false;
        const a = frame.getBoundingClientRect(),
          b = frame.parentElement.getBoundingClientRect();
        return (
          a.width > 0 &&
          a.height > 0 &&
          a.left >= b.left - 1 &&
          a.right <= b.right + 1 &&
          a.top >= b.top - 1 &&
          a.bottom <= b.bottom + 1
        );
      }, root + " iframe");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "horizontal overflow " + width,
      );
    };
    const frame = p.frameLocator("#stage iframe");
    // Playwright's nested locator reports unscaled child coordinates for
    // transformed iframes. Click the visible center in the outer viewport.
    async function openPreview(selector) {
      const control = p.frameLocator(selector).locator("#intro button");
      await control.waitFor();
      const box = await p.locator(selector).boundingBox();
      const position = await control.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [
          (r.x + r.width / 2) / innerWidth,
          (r.y + r.height / 2) / innerHeight,
        ];
      });
      await p.mouse.click(
        box.x + box.width * position[0],
        box.y + box.height * position[1],
      );
    }
    const active = async (id) => {
      await frame.locator("body[data-step=" + id + "]").waitFor();
      await visible('[data-chapter="' + id + '"][aria-pressed=true]');
    };
    await p.goto(pathToFileURL("dist/studio-demo/index.html").href);
    await click("[data-page=gallery]");
    await visible("#filters select");
    await p.selectOption("[data-filter=tags]", { label: "Mùa xuân" });
    await p.selectOption("[data-filter=features]", { label: "Lời nhắn thoại" });
    await count(1);
    await visible('[data-template="sakura@1"]');
    const heart = '[data-template="sakura@1"] .favorite';
    await click(heart);
    await visible(heart + '[aria-pressed="true"]:focus');
    await p.keyboard.press("Enter");
    await visible(heart + '[aria-pressed="false"]:focus');
    assert.equal((await p.textContent("#notice")).trim(), "");
    await p.selectOption("[data-filter=colors]", { label: "Xanh dương" });
    await count(0);
    await click("#filters button");
    await p.selectOption("[data-filter=order]", { label: "Tên A–Z" });
    const names = await p.locator(".tile h3").allTextContents();
    assert(names.length >= 4);
    assert.deepEqual(
      names,
      [...names].sort((a, b) => a.localeCompare(b, "vi")),
    );
    assert.equal(p.frames().length, 1);
    await click('[data-template="sakura@1"] .art');
    const demo = p.frameLocator("#popup iframe");
    await openPreview("#popup iframe");
    await demo.locator("body[data-step=album]").waitFor();
    await click("#popup [data-device=desktop]");
    assert.equal(await demo.locator("body").evaluate(() => innerWidth), 1280);
    await demo.locator("body[data-step=album]").waitFor();
    await click("#popup .detail-star");
    await visible("#popup .detail-star[aria-pressed=true]");
    for (const width of [360, 768, 1366])
      await fit(".detail-frame", width, 820);
    await click("#popup .primary");
    await saved();
    await active("intro");
    await click("#rename");
    await p.fill("#project-name", "Gửi người thân");
    await click("#rename-dialog .primary");
    await p.waitForSelector("#rename-dialog", { state: "hidden" });
    assert.equal(await p.textContent("#project-title"), "Gửi người thân");
    const initial = await download("#save");
    await openPreview("#stage iframe");
    await active("album");
    await frame.locator("#browse svg").waitFor();
    await click("#desktop");
    await active("album");
    assert.equal(await frame.locator("body").evaluate(() => innerWidth), 1280);
    await click("#phone");
    assert.equal(await frame.locator("body").evaluate(() => innerWidth), 390);
    for (const width of [360, 390, 768, 899, 900, 1024, 1366, 1600])
      await fit("#stage", width, 820);
    for (const id of ["party", "letter", "present", "end", "intro"]) {
      await click('[data-chapter="' + id + '"]');
      await active(id);
    }
    await click("#light");
    await frame
      .locator('#quality[aria-pressed="true"]')
      .waitFor({ state: "attached" });
    await click("#refresh");
    await active("intro");
    await click("#show-preview");
    await visible("#editor.focused");
    await p.keyboard.press("Escape");
    await visible("#editor:not(.focused)");
    await click("[data-tab=themes]");
    await p.fill("#panel input[type=search]", "ho bang");
    assert.equal(await p.locator(".themes button:visible").count(), 1);
    await click('[data-theme="winter"]');
    await click("#expand");
    await click("#expand");
    assert(await p.locator("#export").evaluate((b) => !!b.closest("[inert]")));
    await click("#cancel-template");
    assert.equal(await p.inputValue("#panel input[type=search]"), "ho bang");
    await visible('[data-theme="winter"]:focus');
    await click("[data-tab=audio]");
    await visible("#panel h1");
    assert(await p.locator("#panel input[type=file]").count());
    await click("[data-tab=design]");
    await visible("#panel .palette");
    await click("[data-tab=flow]");
    await click('input[aria-label="Mở quà"]');
    assert.equal(await p.locator("[data-chapter=present]").count(), 0);
    await click("#undo");
    await visible("[data-chapter=present]");
    await saved();
    assert.equal(await download("#save"), initial);
    await click("#export");
    await visible("#confirm-export:enabled");
    const html = await download("#confirm-export");
    assert(!html.includes("studioPreview"));
    assert(!html.includes("Gửi người thân"));
    await click("#home");
    await visible('.project h3:has-text("Gửi người thân")');
    assert.deepEqual(errors, []);
    console.log(
      "Beta gallery, device changes, chapter timeline, metadata, cancel, preview isolation and offline HTML OK",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
