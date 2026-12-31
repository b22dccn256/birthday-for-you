const fs = require("node:fs");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");
const { build } = require("../shop/build.cjs");
const catalog = require("../shop/catalog.json");
const dir = "test-results/shop";
const href = (name) => pathToFileURL(dir + "/" + name + "/index.html").href;

async function run() {
  const incomplete = { ...catalog, contact: {} };
  assert.throws(() => build(incomplete, dir, true), /Zalo|zalo/);
  build(incomplete, dir);
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      offline: true,
      viewport: { width: 390, height: 844 },
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push("Unexpected network call");
    });
    await p.goto(href("shop"));
    assert(await p.isVisible("#trial"));
    assert.equal(await p.locator(".channels a[href]").count(), 0);
    build(catalog, dir, true);
    await p.reload();
    assert(!(await p.isVisible("#trial")));
    const layouts = async () => {
      for (const w of [320, 768, 1050, 390]) {
        await p.setViewportSize({ width: w, height: 844 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "layout " + w + " " + p.url(),
        );
      }
    };
    await layouts();
    const card = p.frameLocator("#sample");
    await p.evaluate(() => document.fonts.ready);
    await p.locator("#sample").scrollIntoViewIfNeeded();
    await card.locator("#wish").evaluate(() => document.fonts.ready);
    await card.locator("#wish").click();
    await card.locator("#again").click();
    await p.click("#swatches button[value=iris]");
    await p.fill("#deadline", "2099-12-31");
    let brief;
    for (const item of catalog.packages) {
      await p.click(".plans button[value=" + item.id + "]");
      await p.click("#request button");
      brief = await p.inputValue("#brief");
      assert(
        brief.includes(item.name) &&
          brief.includes("Tím iris") &&
          brief.includes(item.price.toLocaleString("vi-VN")),
      );
      for (const key of ["zalo", "messenger"])
        assert.equal(
          await p.getAttribute("#" + key, "href"),
          catalog.contact[key],
        );
      const mail = new URL(await p.getAttribute("#email", "href"));
      assert.equal(mail.pathname, catalog.contact.email);
      assert.equal(mail.searchParams.get("body"), brief);
      await p.keyboard.press("Escape");
    }
    assert.deepEqual(errors, []);
    if (!fs.existsSync("shop/merchant.html")) {
      console.log(
        "Store and three contact channels passed. Seller-only files not installed.",
      );
      return;
    }
    await p.goto(href("merchant"));
    await layouts();
    await p.fill("#incoming", brief);
    await p.click("#load");
    assert.equal(await p.inputValue("#plan"), "GIONG");
    assert.equal(await p.inputValue("#date"), "2099-12-31");
    await p.click("#record");
    await p.selectOption(".record select", { label: "Đang làm" });
    await p.reload();
    assert.equal(await p.inputValue(".record select"), "Đang làm");
    const backup = p.waitForEvent("download");
    await p.click("#backup");
    const json = dir + "/backup.json";
    await (await backup).saveAs(json);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.setInputFiles("#import", json);
    await p.waitForSelector(".record select");
    assert.equal(await p.inputValue(".record select"), "Đang làm");
    await p.fill("#incoming", brief);
    await p.click("#load");
    const sample = "An </script><h1>test</h1>";
    await p.fill("#name", sample);
    await p.fill("#words", "Lời chúc thử");
    await p.fill("#signature", "Từ người gửi");
    const photo = {
      name: "photo.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZFcAAAAASUVORK5CYII=",
        "base64",
      ),
    };
    await p.setInputFiles("#images", Array(13).fill(photo));
    await p.click("#preview");
    assert(await p.isDisabled("#export"));
    assert((await p.textContent("#feedback")).includes("12"));
    await p.setInputFiles("#images", photo);
    // Silent PCM test fixture.
    const wav = Buffer.alloc(1644);
    wav.write("RIFF");
    wav.writeUInt32LE(1636, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(16000, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(1600, 40);
    await p.setInputFiles("#voice", {
      name: "test.wav",
      mimeType: "audio/wav",
      buffer: wav,
    });
    await p.click("#preview");
    await p.waitForSelector("#export:enabled");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#export"),
    ]);
    const target = dir + "/delivery.html";
    await file.saveAs(target);
    await p.fill("#words", "Đổi nội dung");
    assert(await p.isDisabled("#export"));
    await p.selectOption("#plan", "THU");
    assert(!(await p.isVisible("#voice")) && !(await p.isVisible("#images")));
    const content = fs.readFileSync(target, "utf8");
    assert(
      !content.includes(catalog.contact.email) && !content.includes("BFY-"),
    );
    await p.goto(pathToFileURL(target).href);
    assert.equal(await p.textContent("#name"), sample);
    await p.click("#wish");
    await p.waitForSelector("#memories audio");
    assert.equal(await p.locator("#memories img").count(), 1);
    await p.click("#again");
    assert.deepEqual(errors, []);
    console.log(
      "Store, three plans, contact drafts, ledger and offline delivery passed",
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
