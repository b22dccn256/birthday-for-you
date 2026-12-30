const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      pathToFileURL("dist/studio-demo/index.html").href + "#editor",
    );
    const field = page.locator("#panel input").first();
    await field.fill("Last good draft");
    await page.waitForFunction(() =>
      document.querySelector("#draft-status").textContent.includes("Đã lưu"),
    );
    for (const broken of [
      "{bad",
      JSON.stringify({
        ...require("../cards/demo/card.json"),
        themeVersion: 999,
      }),
    ]) {
      await page.setInputFiles("#file", {
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from(broken),
      });
      await page.waitForFunction(() => !document.querySelector("#file").value);
      assert.equal(await field.inputValue(), "Last good draft");
      assert(await page.isVisible("#info.error"));
    }
    // Abort the transaction after both puts. No metadata or asset may commit.
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        const req = put.apply(this, args);
        if (this.name === "versions") this.transaction.abort();
        return req;
      };
    });
    await field.fill("Recover via JSON");
    await page.waitForFunction(() =>
      document
        .querySelector("#draft-status")
        .textContent.includes("Không thể lưu"),
    );
    const event = page.waitForEvent("download");
    await page.click("#save");
    const backup = JSON.parse(
      fs.readFileSync(await (await event).path(), "utf8"),
    );
    assert.equal(backup.recipient, "Recover via JSON");
    assert(backup.assets[backup.memories[0].file]);
    await page.reload();
    await page.click("#drafts");
    await page.click("#projects article:first-child button:first-child");
    await page.waitForSelector("#library", { state: "hidden" });
    assert.equal(await field.inputValue(), "Last good draft");
    assert.deepEqual(errors, []);
    console.log(
      "Invalid JSON, unknown revision, aborted write, backup and recovery OK",
    );
  } finally {
    await browser.close();
  }
})();
