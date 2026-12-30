const { chromium } = require("playwright-core");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      offline: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const tap = (s) => p.tap(s),
      visible = (s) => p.waitForSelector(s);
    const saved = () =>
      p.waitForFunction(() =>
        document
          .querySelector("#draft-status")
          .textContent.startsWith("Đã lưu"),
      );
    async function download(s) {
      const result = p.waitForEvent("download");
      await tap(s);
      return fs.readFileSync(await (await result).path(), "utf8");
    }
    async function fit(width, height) {
      await p.setViewportSize({ width, height });
      await p.waitForFunction(
        () =>
          Math.abs(
            document.querySelector("#editor").clientHeight -
              visualViewport.height,
          ) < 2,
      );
      assert(
        await p.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll(
              "#editor header,#panel,#editor nav,#guide,#quick-actions",
            ),
          ].every((e) => e.scrollWidth <= e.clientWidth + 1),
        ),
        "overflow " + width,
      );
      assert.equal(await p.locator("iframe").count(), 1);
    }
    const url = pathToFileURL("dist/studio-demo/index.html").href;
    await p.goto(url);
    await tap("#choose");
    await visible("#quick-intro");
    await tap('[data-template="sakura@1"] .art');
    await visible("#popup iframe");
    await tap("#popup .primary");
    assert.equal(await p.locator("iframe").count(), 0);
    await tap(".new-card .primary");
    await visible(".new-card input:invalid");
    await p.locator(".new-card input").first().fill("Hạ An");
    await p.fill(".new-card input[type=date]", "2001-03-05");
    await p
      .locator(".new-card select")
      .last()
      .selectOption({ label: "Bạn bè" });
    await tap("#choose-again");
    await tap('[data-template="sakura@1"] .use');
    assert.equal(
      await p.locator(".new-card input").first().inputValue(),
      "Hạ An",
    );
    assert.equal(
      await p.inputValue(".new-card input[type=date]"),
      "2001-03-05",
    );
    await tap(".new-card .primary");
    await visible("#include-album");
    await saved();
    for (const [w, h] of [
      [320, 620],
      [360, 740],
      [600, 815],
      [768, 1024],
      [844, 390],
      [900, 720],
      [1366, 820],
      [390, 844],
    ])
      await fit(w, h);
    await tap("#sheet-up");
    await visible("[data-sheet=high]");
    await tap("#include-album");
    assert.equal(await p.locator("[data-chapter=album]").count(), 0);
    await tap("#undo");
    assert(await p.isChecked("#include-album"));
    assert.equal(await p.locator("[data-chapter=album]").count(), 1);
    await tap("#redo");
    assert.equal(await p.isChecked("#include-album"), false);
    await tap("#include-album");
    const png = await p.evaluate(
      () => document.createElement("canvas").toDataURL().split(",")[1],
    );
    await p.setInputFiles(
      "#panel input[type=file]",
      ["a", "b"].map((name) => ({
        name: name + ".png",
        mimeType: "image/png",
        buffer: Buffer.from(png, "base64"),
      })),
    );
    await visible('[data-photo="1"]');
    await p.waitForFunction(
      () => document.querySelectorAll("[data-photo]").length === 2,
    );
    await tap('[data-photo="0"] summary');
    await p
      .locator('[data-photo="0"] details input')
      .first()
      .fill("Ngày gặp nhau");
    await tap('[data-photo="0"] summary');
    const start = await p.locator('[data-photo="0"] img').boundingBox(),
      end = await p.locator('[data-photo="1"] img').boundingBox();
    await p.mouse.move(start.x + 12, start.y + 12);
    await p.mouse.down();
    await p.mouse.move(end.x + 12, end.y + 12, { steps: 5 });
    await p.mouse.up();
    await visible('[data-photo="1"] b:has-text("Ngày gặp nhau")');
    await tap("#step-next");
    await visible("#use-wish");
    await tap("#use-wish");
    const letter = "#panel textarea";
    assert.match(await p.locator(letter).first().inputValue(), /tụi mình/);
    await tap("#include-present");
    await tap("#step-back");
    await tap("#step-next");
    assert.equal(await p.isChecked("#include-present"), false);
    await p.locator(letter).first().fill("");
    await tap("#step-next");
    await visible("#info.error");
    await p.locator(letter).first().fill("Chúc {recipient} nhiều niềm vui!");
    await tap("#step-next");
    await visible("#quick-save");
    await saved();
    const backup = JSON.parse(await download("#quick-save"));
    assert.equal(backup.recipient, "Hạ An");
    assert.equal(backup.memories.length, 2);
    assert.equal(backup.memories[1].caption, "Ngày gặp nhau");
    assert(!backup.chapters.includes("present"));
    assert.equal(backup.surprise, "");
    assert(!("relation" in backup));
    await tap("#step-next");
    await visible("#confirm-export:enabled");
    const html = await download("#confirm-export");
    assert(!html.includes("studioPreview") && html.includes("Hạ An"));
    await tap("#advanced");
    await tap("#sheet-down");
    await tap("#sheet-down");
    await visible("[data-sheet=low]");
    await tap("[data-tab=letter]");
    assert.equal(
      await p.locator(letter).first().inputValue(),
      backup.letter[0],
    );
    await tap("#extra-tabs");
    await tap("[data-tab=audio]");
    await visible("#panel h1:has-text('Âm thanh')");
    await tap("#more summary");
    assert.deepEqual(JSON.parse(await download("#save")), backup);
    await tap("#expand");
    await visible("#editor.focused");
    await tap("#expand");
    const drag = await p.locator("#sheet-handle").boundingBox();
    await p.mouse.move(drag.x + 10, drag.y + 18);
    await p.mouse.down();
    await p.mouse.move(drag.x + 10, drag.y - 88);
    await p.mouse.up();
    await visible("[data-sheet=high]");
    const tools = await p.locator("#expand").boundingBox();
    const bar = await p.locator("#sheet-bar").boundingBox();
    assert(
      tools.y + tools.height <= bar.y,
      "Preview controls overlap the sheet",
    );
    await tap("#home");
    await visible(".project");
    assert.equal(await p.locator(".project").count(), 1);
    await p.reload();
    await tap(".project .art");
    await tap("#more summary");
    assert.deepEqual(JSON.parse(await download("#save")), backup);
    assert.deepEqual(errors, []);
    console.log(
      "Quick Create, touch navigation, 3 sheet heights, responsive layouts, drag reorder, undo/redo, offline HTML and project recovery OK",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
