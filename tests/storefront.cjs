const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const { build } = require("../tools/pages/build.cjs");
const { routes } = require("../tools/pages/routes.cjs");
const { createServer } = require("../tools/pages/serve.cjs");
const catalog = require("../shop/catalog.json");

async function run() {
  const work = "test-results/storefront";
  const pages = routes(undefined, undefined, true);
  assert(![...pages.values()].some((p) => p.type === "card"));
  for (const { source } of pages.values()) {
    if (!source) continue;
    const target = path.join(work, source);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join("dist", source), target);
  }
  const origin = "https://example.org/birthday/";
  await build(work, { storefront: true, url: origin });
  const site = path.resolve(work, "storefront");
  for (const name of [
    "merchant",
    "tran",
    "cards/tran",
    "private",
    "studio-private",
  ])
    assert(!fs.existsSync(path.join(site, name)));
  const server = createServer(site);
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = "http://127.0.0.1:" + server.address().port + "/";
    const p = await browser.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.route("**/*", (handler) => {
      const url = handler.request().url();
      if (url.startsWith(base)) return handler.continue();
      errors.push(url);
      return handler.abort();
    });
    async function audit() {
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const violations = await p.evaluate(async () => {
        const issues = await axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        });
        return issues.violations.map(({ id, nodes }) => [
          id,
          nodes[0].target,
          nodes[0].failureSummary,
        ]);
      });
      assert.deepEqual(violations, [], p.url() + JSON.stringify(violations));
    }
    const audited = new Set();
    for (const [route, page] of pages) {
      if (page.source || page.to) continue;
      await p.goto(base + route);
      assert.equal(
        await p.getAttribute('link[rel="canonical"]', "href"),
        origin + route,
      );
      assert.equal(await p.locator("main h1").count(), 1);
      const urls = await p
        .locator("a[href]")
        .evaluateAll((links) => links.map((a) => a.href));
      for (const url of urls) {
        if (url.startsWith(base))
          assert(
            pages.has(new URL(url).pathname.slice(1)),
            route + " links to " + url,
          );
      }
      for (const width of [320, 375, 390, 768, 1024, 1440]) {
        await p.setViewportSize({ width, height: 820 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          route + " at " + width,
        );
      }
      if (!audited.has(page.type)) {
        await audit();
        audited.add(page.type);
      }
      if (page.type === "product") {
        const href = new URL(
          await p.locator(".detail .primary").evaluate((a) => a.href),
        );
        assert.equal(
          href.searchParams.get("template"),
          page.theme.id + "@" + page.theme.version,
        );
        assert.equal(
          await p.getAttribute(".detail .play", "data-title"),
          page.theme.name,
        );
      }
    }
    await p.goto(base);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click(".filters [value=family]");
    assert.equal(await p.locator(".gallery article:visible").count(), 2);
    await p.click("#search-link");
    await p.fill("#query", "nang am");
    assert.equal(await p.locator(".gallery article:visible").count(), 1);
    assert.equal(await p.textContent("#count"), "1 mẫu");
    assert(await p.isVisible('#count[role="status"]'));
    await p.setViewportSize({ width: 1280, height: 800 });
    assert.equal(await p.inputValue("#query"), "nang am");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click(".gallery article:visible .favorite");
    await p.click("#saved");
    await p.press(".gallery article:visible .favorite", "Space");
    assert(await p.isVisible("#empty button:focus"));
    await p.click("#empty button");
    await p.click('[data-id="amber"] .favorite');
    await p.click("#favorites");
    await p.waitForSelector("article:visible");
    assert.equal(await p.locator(".gallery article:visible").count(), 1);
    await p.reload();
    await p.click("article:visible .choose");
    await p.waitForURL(base + "products/nang-am/");
    assert.equal(await p.getAttribute(".favorite", "aria-pressed"), "true");
    assert.equal(p.frames().length, 1);
    await p.click(".detail .play");
    assert(await p.isVisible("#demo-preview button:focus"));
    await p.frameLocator("#demo-stage iframe").locator("#intro button").click();
    await p.frameLocator("#demo-stage iframe").locator("#album").waitFor();
    await p.click("#demo-preview button");
    await p.waitForSelector("#demo-stage iframe", { state: "detached" });
    await p.click(".detail .primary");
    await p.waitForSelector("#popup .new-card");
    assert.equal(await p.inputValue("#popup .new-card select"), "amber@1");
    await p.fill("#popup .new-card input[required]:not([type=date])", "Minh");
    await p.fill("#popup input[type=date]", "2000-04-12");
    await p.click("#popup .new-card .primary");
    await p.waitForSelector("#quick-actions");
    await p.goto(base + "studio/?template=absent");
    await p.waitForSelector("#choose");
    assert(!(await p.isVisible("#popup")));
    await p.click('[data-page="favorites"]');
    await p.waitForSelector('[data-template="amber@1"]');
    for (const item of catalog.packages) {
      await p.goto(base + "shop/");
      await p.click('.plans a[href$="plan=' + item.id + '"]');
      await p.waitForSelector("#request");
      await p.waitForSelector("#sample:visible");
      assert((await p.textContent("#current-plan")).includes(item.name));
      const width = await p
        .frameLocator("#sample")
        .locator("body")
        .evaluate((el) => el.clientWidth);
      assert(width > 300);
      assert.equal(await p.inputValue("#plan"), item.id);
      assert(
        (await p.textContent("#summary")).includes(
          item.price.toLocaleString("vi-VN"),
        ),
      );
      await p.click("#request .primary");
      assert(!(await p.isVisible("#review-order")));
      await p.click("#swatches [value=sage]");
      await p.evaluate(() => {
        window.events = [];
        window.addEventListener("birthday:store", (e) =>
          window.events.push(e.detail),
        );
      });
      await p.fill("#deadline", "2099-02-01");
      const name = "Hà </script><p>test</p>";
      await p.fill("#recipient", name);
      await p.fill("#words", "Chúc mừng sinh nhật!");
      await p.fill("#signature", "Từ An");
      await p.click("#preview-order");
      const frame = p.frameLocator("#sample");
      await frame.locator("#wish").click();
      await frame.locator("#again").waitFor();
      assert.equal(await frame.locator("#name").textContent(), name);
      assert.equal(
        await frame.locator("#words").textContent(),
        "Chúc mừng sinh nhật!",
      );
      await p.click("#request .primary");
      const brief = await p.inputValue("#brief");
      assert.deepEqual(await p.evaluate(() => window.events), [
        { action: "review_order", item: item.id },
      ]);
      assert.match(brief, /^Birthday For You · BFY-[A-F0-9]{8}\n/);
      for (const value of [
        name,
        item.name,
        "01/02/2099",
        "Xanh ngọc",
        "Chúc mừng sinh nhật!",
        "Từ An",
      ])
        assert(brief.includes(value), value);
      assert.equal(
        new URL(await p.getAttribute("#email", "href")).searchParams.get(
          "body",
        ),
        brief,
      );
      assert.equal(await p.getAttribute("#zalo", "href"), catalog.contact.zalo);
      assert.equal(
        await p.getAttribute("#messenger", "href"),
        catalog.contact.messenger,
      );
      assert(
        !(await p.evaluate(() =>
          JSON.stringify(localStorage).includes("Chúc mừng sinh nhật!"),
        )),
      );
      await p.keyboard.press("Escape");
      assert.equal(await p.inputValue("#recipient"), name);
    }
    assert.deepEqual(errors, []);
    console.log(
      "Storefront routes, accessibility, filters, favorites, 3D demo, Studio and three handoffs passed.",
    );
  } finally {
    server.close();
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
