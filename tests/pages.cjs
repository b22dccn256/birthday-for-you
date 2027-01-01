const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const { themes } = require("../src/template-engine/registry.cjs");
const { base, routes } = require("../tools/pages/routes.cjs");
const { build } = require("../tools/pages/build.cjs");

async function run() {
  const pages = routes();
  assert.throws(() => routes(themes, [{ slug: "../other", aliases: [] }]));
  assert.throws(() =>
    routes(themes, [{ slug: "other", aliases: ["studio/"] }]),
  );
  const winter = themes.find((t) => t.id === "winter");
  const future = routes([...themes, { ...winter, version: 20 }]);
  assert.equal(future.get("templates/winter/").theme.version, 20);
  assert.equal(
    future.get("templates/winter/v1/").source,
    "templates/winter/v1/index.html",
  );

  // Exercise the actual publisher with synthetic cards. No private/ or release access in CI.
  const dist = "test-results/pages";
  for (const [route, page] of pages) {
    if (!page.source) continue;
    const target = path.join(dist, page.source);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (page.type === "card") fs.writeFileSync(target, "card-fixture");
    else if (page.type === "template" || page.type === "version") {
      assert.ok(fs.statSync(path.join("dist", page.source)).size > 0);
      fs.writeFileSync(target, route);
    } else fs.copyFileSync(path.join("dist", page.source), target);
  }
  fs.writeFileSync(dist + "/unpublished.html", "do not copy");
  await build(dist);
  const site = dist + "/pages/";
  const read = (route) => fs.readFileSync(site + route + "index.html", "utf8");
  assert(!fs.existsSync(site + "unpublished.html"));
  assert(!fs.existsSync(site + "shop") && !fs.existsSync(site + "order.js"));
  const sitemap = fs.readFileSync(site + "sitemap.xml", "utf8");
  assert(!sitemap.includes("/cards/") && !sitemap.includes("/studio/"));
  for (const [path, page] of pages) {
    if (page.type !== "product") continue;
    assert(sitemap.includes(base + path));
    assert(
      read(path).includes(
        'property="og:image" content="' + base + "covers/" + page.theme.id,
      ),
    );
    assert(read(path).includes('"price":0'));
    assert(!read(path).includes("custom-order"));
  }
  assert(!read("").includes("cards/tran"));
  assert.equal(read("cards/tran/"), "card-fixture");
  assert(read("studio/").includes('class="wordmark" href="../"'));
  assert.equal(read("studio/"), read("studio-demo/"));
  assert(
    fs.readFileSync(site + "404.html", "utf8").includes('href="' + base + '"'),
  );

  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const requests = [];
    await p.route("**/*", (handler) => {
      const request = handler.request();
      const url = new URL(request.url());
      if (!url.href.startsWith(base)) {
        errors.push(url.origin);
        return handler.abort();
      }
      const route = url.pathname.slice(new URL(base).pathname.length);
      if (["site.css", "site.js"].includes(route))
        return handler.fulfill({ path: site + route });
      if (
        route.startsWith("covers/") &&
        /^covers\/[a-z0-9-]+\.webp$/.test(route)
      )
        return handler.fulfill({ path: site + route });
      if (request.method() === "HEAD") requests.push(route);
      if (!pages.has(route)) return handler.fulfill({ status: 404 });
      return handler.fulfill({
        contentType: "text/html; charset=utf-8",
        body: read(route),
      });
    });
    for (const [route, { to }] of pages) {
      if (!to) continue;
      await p.goto(base + route + "?from=x#test", { waitUntil: "commit" });
      const target = new URL(to, base);
      target.search = "?from=x";
      if (!target.hash) target.hash = "#test";
      await p.waitForURL(target.href);
    }
    await p.goto(base);
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const issues = await p.evaluate(async () => {
      const { violations } = await axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });
      return violations.map(({ id, nodes }) => [id, nodes[0].failureSummary]);
    });
    assert.deepEqual(issues, []);
    assert.equal(
      await p.getAttribute(".actions .primary", "href"),
      "#templates",
    );
    assert.equal(await p.getAttribute(".tools .studio", "href"), "studio/");
    assert(pages.has(await p.getAttribute(".actions .play", "href")));
    assert.equal(await p.getAttribute('link[rel="canonical"]', "href"), base);
    await p.setViewportSize({ width: 390, height: 844 });
    assert.equal(await p.locator("footer .contact a[href]").count(), 3);
    assert.equal(
      await p.getAttribute('footer a[href*="#editor"]', "href"),
      "studio/#editor",
    );
    for (const href of await p
      .locator('footer a[href^="#"]')
      .evaluateAll((links) => links.map((a) => a.hash))) {
      assert.equal(await p.locator(href).count(), 1);
    }
    await p.click("#privacy");
    assert(await p.isVisible("#sharing[open]"));
    await p.keyboard.press("Escape");
    assert(await p.evaluate(() => document.activeElement.id === "privacy"));
    await p.click("footer .back-top");
    await p.waitForURL(base + "#top");
    assert.equal(await p.evaluate(() => window.scrollY), 0);
    await p.setViewportSize({ width: 667, height: 320 });
    await p.press("#menu", "Enter");
    assert.equal(await p.getAttribute("#menu", "aria-expanded"), "true");
    assert(await p.isVisible("#links a:first-child:focus"));
    await p.focus("#links a:last-child");
    assert(
      await p.evaluate(
        () =>
          document.activeElement.getBoundingClientRect().bottom <= innerHeight,
      ),
    );
    await p.keyboard.press("Escape");
    assert.equal(await p.getAttribute("#menu", "aria-expanded"), "false");
    assert(await p.isVisible("#menu:focus"));
    await p.keyboard.press("Enter");
    await p.focus("#links a:last-child");
    await p.keyboard.press("Tab");
    assert(await p.isVisible("#search-link:focus"));
    assert(!(await p.isVisible("#links")));
    await p.setViewportSize({ width: 390, height: 844 });
    for (const section of ["templates", "guide", "cards"]) {
      await p.click("#menu");
      await p.click('#links a[href="#' + section + '"]');
      await p.waitForURL(base + "#" + section);
      assert(!(await p.isVisible("#links")));
      assert(
        await p
          .locator("#" + section)
          .evaluate((el) => el.getBoundingClientRect().top < innerHeight),
      );
    }
    await p.evaluate(() => {
      navigator.clipboard.writeText = async (text) => {
        window.copied = text;
      };
    });
    for (const width of [320, 390, 768, 1024, 1366]) {
      await p.setViewportSize({ width, height: 800 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await p.click("#search-link");
    await p.evaluate(async () => {
      await Promise.all([...document.images].map((img) => img.decode()));
    });
    await p.fill("#query", "nang am");
    assert.equal(await p.locator("article:visible").count(), 1);
    await p.click("article:visible .copy");
    assert.equal(
      await p.evaluate(() => window.copied),
      base + "templates/amber/",
    );
    await p.fill("#query", "no-match");
    await p.click("#empty button");
    assert.equal(
      await p.locator("article:visible").count(),
      [...pages.values()].filter((v) => v.type === "template").length,
    );
    async function search(value) {
      await p.fill("#code", value);
      await p.press("#code", "Enter");
    }
    await search("https://example.org/tran/");
    assert.equal(await p.getAttribute("#code", "aria-invalid"), "true");
    assert.equal(await p.getAttribute("#code", "aria-describedby"), "message");
    assert(await p.textContent("#message"));
    assert.equal(requests.length, 0);
    await search("unknown-card");
    await p.waitForSelector('#code[aria-invalid="true"]');
    for (const value of ["Tran", base + "tran/?from=x", base + "cards/tran/"]) {
      await search(value);
      await p.waitForSelector("#open");
      assert(await p.evaluate(() => document.activeElement.id === "open"));
      assert.equal(await p.getAttribute("#open", "href"), "cards/tran/");
      await p.click("#result .copy");
      assert.equal(await p.evaluate(() => window.copied), base + "cards/tran/");
    }
    await p.click("#open");
    await p.waitForURL(base + "cards/tran/");
    assert.equal(await p.textContent("body"), "card-fixture");
    assert.deepEqual(errors, []);
    console.log("Pages links, redirects, lookup and copy passed");
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
