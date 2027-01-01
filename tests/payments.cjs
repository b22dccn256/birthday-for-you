const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID, createHmac } = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");
const { gateway } = require("../payments/sepay.cjs");
const { application } = require("../payments/server.cjs");
const { simulation } = require("../payments/preview.cjs");
const { build } = require("../tools/pages/build.cjs");
const { routes } = require("../tools/pages/routes.cjs");
const url = "https://shop.example.org/";
const env = {
  STOREFRONT_URL: url,
  SEPAY_MERCHANT_ID: "shop-001",
  SEPAY_SECRET_KEY: "spsk_test_demo",
  SEPAY_IPN_SECRET: "mock-ipn",
};
const work = path.resolve("test-results/payments");
const site = path.join(work, "checkout");
const listen = (server, port = 0) =>
  new Promise((ok, fail) =>
    server.once("error", fail).listen(port, "127.0.0.1", ok),
  );
const close = (server) => new Promise((ok) => server.close(ok));
function payment({ invoice, fields }) {
  const order = {
    id: randomUUID(),
    order_status: "CAPTURED",
    order_invoice_number: invoice,
    order_amount: fields.order_amount + ".00",
    order_currency: "VND",
  };
  const transaction = {
    id: randomUUID(),
    transaction_type: "PAYMENT",
    transaction_status: "APPROVED",
    transaction_amount: fields.order_amount,
    transaction_currency: "VND",
  };
  return { notification_type: "ORDER_PAID", order, transaction };
}
async function api() {
  const records = new Map();
  let checks = 0;
  const provider = gateway(env, async (address, options) => {
    const invoice = address.split("/").at(-1);
    assert.equal(
      address,
      "https://pgapi-sandbox.sepay.vn/v1/order/detail/" + invoice,
    );
    assert.equal(
      options.headers.Authorization,
      "Basic " + Buffer.from("shop-001:spsk_test_demo").toString("base64"),
    );
    assert.equal(options.redirect, "error");
    checks++;
    const entry = records.get(invoice);
    if (!entry) return new Response(null, { status: 404 });
    return Response.json({
      data: { ...entry.order, transactions: [entry.transaction] },
    });
  });
  assert.throws(() => gateway({}));
  assert.throws(() => gateway({ ...env, SEPAY_ENV: "production" }));
  assert.throws(() =>
    gateway({ ...env, SEPAY_IPN_SECRET: env.SEPAY_SECRET_KEY }),
  );
  assert.throws(() => gateway({ ...env, STOREFRONT_URL: url + "folder/" }));
  const prod = gateway({
    ...env,
    SEPAY_ENV: "production",
    SEPAY_SECRET_KEY: "spsk_live_demo",
  });
  assert.equal(
    prod.checkout({ amount: 49000, tier: "ANH", invoice: "BFY" }).action,
    "https://pay.sepay.vn/v1/checkout/init",
  );
  const file = path.join(work, randomUUID() + ".sqlite");
  let server = application({ provider, site, file });
  await listen(server);
  async function call(route, cookie = "", body, status = 200, headers = {}) {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/" + route,
      {
        method: body ? "POST" : "GET",
        body: body ? JSON.stringify(body) : undefined,
        headers: {
          cookie,
          "Content-Type": "application/json",
          origin: url.slice(0, -1),
          ...headers,
        },
      },
    );
    assert.equal(response.status, status, route + " status " + response.status);
    if (!route.startsWith("api/")) return;
    assert.match(response.headers.get("Cache-Control"), /no-store/);
    return {
      ...(await response.json()),
      cookie: response.headers.get("set-cookie"),
    };
  }
  const session = async () => {
    const { cookie } = await call("api/offers");
    assert.match(
      cookie,
      /^__Host-bfy=.+HttpOnly; SameSite=Lax; Path=\/; Max-Age=31536000; Secure/,
    );
    return cookie.split(";")[0];
  };
  const notify = (event, status = 200, key = env.SEPAY_IPN_SECRET) =>
    call("api/sepay/ipn", "", event, status, {
      "X-Secret-Key": key,
      origin: "",
    });
  try {
    const owner = await session(),
      other = await session();
    await call("api/demo/checkout", owner, {}, 404);
    await call(".env", "", null, 404);
    await call("shop/catalog.json", "", null, 404);
    await call("api/template", "", null, 401);
    await call("api/template", owner, null, 403);
    const input = { card: require("../cards/demo/card.json"), assets: {} };
    const order = {
      request: randomUUID(),
      tier: "FULL",
      expected: 49000,
      input,
      consent: true,
    };
    await call("api/checkout", owner, { ...order, tier: "ANH" }, 400);
    await call("api/checkout", owner, { ...order, consent: false }, 400);
    await call("api/checkout", owner, order, 403, {
      origin: "https://other.example.org",
    });
    await call("api/checkout", owner, { ...order, expected: 1 }, 409);
    await call("api/checkout", owner, { ...order, tier: "sakura" }, 400);
    await call(
      "api/checkout",
      owner,
      { ...order, request: [order.request] },
      400,
    );
    const first = await call("api/checkout", owner, order);
    const { invoice, fields } = first;
    assert.equal(first.action, "https://pay-sandbox.sepay.vn/v1/checkout/init");
    assert.equal((await call("api/checkout", owner, order)).invoice, invoice);
    assert.deepEqual(Object.keys(fields), [
      "order_amount",
      "merchant",
      "currency",
      "operation",
      "order_description",
      "order_invoice_number",
      "success_url",
      "error_url",
      "cancel_url",
      "lang",
      "signature",
    ]);
    const target = url + "payment/?invoice=" + invoice + "&result=";
    const signed =
      "order_amount=49000,merchant=shop-001,currency=VND,operation=PURCHASE,order_description=Birthday For You FULL " +
      invoice +
      ",order_invoice_number=" +
      invoice +
      ",success_url=" +
      target +
      "success,error_url=" +
      target +
      "error,cancel_url=" +
      target +
      "cancel";
    assert.equal(
      fields.signature,
      createHmac("sha256", env.SEPAY_SECRET_KEY)
        .update(signed)
        .digest("base64"),
    );
    assert(!JSON.stringify(fields).includes(env.SEPAY_SECRET_KEY));
    const status = "api/orders/" + invoice;
    await call(status, other, null, 404);
    assert.equal(
      (await call(status + "?result=success", owner, {})).granted,
      false,
    );
    await call(status, owner, {});
    assert.equal(checks, 1);
    const receipt = payment(first);
    await notify(receipt, 401, "fake");
    await notify(
      { ...receipt, order: { ...receipt.order, order_amount: "1.00" } },
      409,
    );
    await notify(
      {
        ...receipt,
        transaction: { ...receipt.transaction, transaction_currency: "USD" },
      },
      409,
    );
    await notify(
      {
        ...receipt,
        transaction: { ...receipt.transaction, transaction_status: "PENDING" },
      },
      409,
    );
    await notify(receipt, 409);
    records.set(invoice, receipt);
    await notify(
      { ...receipt, transaction: { ...receipt.transaction, id: randomUUID() } },
      409,
    );
    await call("api/template", owner, null, 403);
    await Promise.all([notify(receipt), notify(receipt)]);
    await notify(receipt);
    assert.equal((await call(status, owner)).granted, true);
    const list = async (cookie) => call("api/offers", cookie);
    const cards = (await list(owner)).cards;
    assert.equal(cards.length, 1);
    assert.equal(cards[0].invoice, invoice);
    assert.equal(cards[0].download, true);
    assert.equal((await list(other)).cards.length, 0);
    await call("api/template", owner, null, 403);
    const pathFor = "api/cards/" + cards[0].id;
    await call(pathFor + "/remove", other, {}, 404);
    await call(pathFor + "/html", other, null, 404);
    await call(pathFor + "/qr", other, null, 404);
    await close(server);
    assert.throws(() => application({ provider: prod, site, file }));
    server = application({ provider, site, file });
    await listen(server);
    assert.equal((await list(owner)).cards[0].id, cards[0].id);
    const bundle = {
      ...order,
      tier: "PACK",
      expected: 119000,
      request: randomUUID(),
    };
    const pack = await call("api/checkout", owner, bundle);
    const second = payment(pack);
    records.set(pack.invoice, {
      ...second,
      transaction: { ...second.transaction, id: receipt.transaction.id },
    });
    await notify(records.get(pack.invoice), 409);
    records.set(pack.invoice, second);
    assert.equal(
      (await call("api/orders/" + pack.invoice, owner, {})).granted,
      true,
    );
    await notify(second);
    assert.equal((await list(owner)).credits[0].remaining, 2);
    const redeem = {
      ...bundle,
      request: randomUUID(),
      expected: 0,
      use: pack.invoice,
      scheduled: Date.now() + 3600000,
    };
    await call("api/checkout", other, redeem, 409);
    const nextCard = await call("api/checkout", owner, redeem);
    assert.equal((await call("api/checkout", owner, redeem)).id, nextCard.id);
    await call("g/" + nextCard.id, "", null, 403);
    await call("g/" + nextCard.id + "/view", "", null, 403);
    await call("api/cards/" + nextCard.id + "/remove", owner, {});
    await call("g/" + nextCard.id, "", null, 404);
    assert.equal((await list(owner)).credits[0].remaining, 1);
    await call("api/checkout", owner, { ...redeem, request: randomUUID() });
    await call(
      "api/checkout",
      owner,
      { ...redeem, request: randomUUID() },
      409,
    );
    const old = (await call("api/backup", owner, {})).code;
    const { code } = await call("api/backup", owner, {});
    await call("api/restore", other, { code: old }, 400);
    const next = (await call("api/restore", other, { code })).cookie.split(
      ";",
    )[0];
    await call("api/restore", other, { code }, 400);
    assert.equal((await list(owner)).cards.length, 0);
    assert.equal((await list(next)).cards.length, 3);
    await notify(
      {
        ...receipt,
        notification_type: "TRANSACTION_VOID",
        order: { ...receipt.order, id: "other" },
      },
      409,
    );
    await notify({ ...receipt, notification_type: "TRANSACTION_VOID" });
    await notify({ ...receipt, notification_type: "TRANSACTION_VOID" });
    await notify(receipt);
    assert.equal((await call(status, next)).state, "void");
    await call("g/" + cards[0].id, "", null, 404);
    await notify({ ...second, notification_type: "TRANSACTION_VOID" });
    assert.equal((await list(next)).cards.length, 0);
    const basic = {
      ...order,
      tier: "ONE",
      expected: 29000,
      request: randomUUID(),
    };
    await call(
      "api/checkout",
      other,
      { ...basic, scheduled: Date.now() + 86400000 },
      400,
    );
    await call(
      "api/checkout",
      other,
      {
        ...basic,
        input: {
          ...input,
          card: {
            ...input.card,
            memories: Array(7).fill(input.card.memories[0]),
          },
        },
      },
      400,
    );
    await call(
      "api/checkout",
      other,
      {
        ...basic,
        input: {
          ...input,
          card: { ...input.card, voice: { file: "audio/test.mp3" } },
        },
      },
      400,
    );
    const single = await call("api/checkout", other, basic);
    records.set(single.invoice, payment(single));
    await notify(records.get(single.invoice));
    const one = (await list(other)).cards[0];
    assert.equal(one.expires - one.issued, 30 * 86400000);
    await call("api/cards/" + one.id + "/html", other, null, 403);
    await call("api/orders/" + single.invoice + "/discard", other, {}, 409);
    const waiting = await call("api/checkout", other, {
      ...basic,
      request: randomUUID(),
    });
    const discard = "api/orders/" + waiting.invoice + "/discard";
    await call(discard, owner, {}, 409);
    await call(discard, other, {});
    assert(
      !(await list(other)).pending.some((p) => p.invoice === waiting.invoice),
    );
    records.set(waiting.invoice, payment(waiting));
    await notify(records.get(waiting.invoice));
    assert(
      (await list(other)).credits.some(
        (c) => c.invoice === waiting.invoice && c.remaining === 1,
      ),
    );
    await close(server);
    server = application({ provider: prod, site, file: ":memory:" });
    await listen(server);
    assert.equal((await list(other)).packAvailable, false);
    await call("api/checkout", other, bundle, 403);
    for (const theme of require("../src/themes/registry.cjs").themes)
      await call(
        "api/checkout",
        other,
        { ...order, input: { card: theme.sample, assets: {} } },
        403,
      );
    console.log(
      "OK SePay, publication, tamper checks, sessions, bundle, schedule, void, production rights",
    );
  } finally {
    await close(server);
    fs.unlinkSync(file);
  }
}
async function browserFlow() {
  const port = 4197;
  const host = "http://127.0.0.1:" + port + "/";
  const server = simulation(port, site);
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await listen(server, port);
    const p = await browser.newPage({
      viewport: { width: 375, height: 820 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.route("**/*", (handler) => {
      const req = handler.request();
      if (
        !req.url().startsWith(host) ||
        (req.postData()?.includes("private-draft") &&
          !req.url().endsWith("/api/checkout"))
      ) {
        errors.push(req.url());
        return handler.abort();
      }
      return handler.continue();
    });
    async function widths() {
      for (const width of [320, 375, 768, 1024, 1440]) {
        await p.setViewportSize({ width, height: 820 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          p.url() + " " + width,
        );
      }
      await p.setViewportSize({ width: 375, height: 820 });
    }
    await p.goto(host + "shop/");
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const issues = await p.evaluate(async () => {
      const scan = await axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });
      return scan.violations.map((v) => [v.id, v.nodes[0].target]);
    });
    assert.deepEqual(issues, []);
    await widths();
    await p.click("#self .featured a");
    assert.equal(await p.locator(".gallery article").count(), 3);
    await p.click('[data-id="sakura"] .choose');
    await p.click(".detail .primary");
    await p.fill("#popup .new-card input[required]:not([type=date])", "An");
    await p.fill("#popup input[type=date]", "2000-04-12");
    await p.click("#popup .new-card .primary");
    await p.waitForSelector("#quick-actions");
    await p.click("#export");
    await p.waitForSelector("#service");
    assert.equal(await p.inputValue("#service"), "FULL");
    await p.check("#publish-consent");
    await p.click("#confirm-export");
    await p.click("[value=success]");
    await p.waitForURL(host + "my-templates/");
    await p.waitForSelector("#card-list img");
    await widths();
    const link = await p.inputValue("#card-list input");
    const guest = await browser.newPage();
    guest.setDefaultTimeout(10000);
    await guest.goto(link);
    await guest.frameLocator("iframe").locator("#intro button").click();
    await guest.frameLocator("iframe").locator("#album").waitFor();
    const qr = await p.request.get(
      await p.locator("#card-list img").evaluate((i) => i.src),
    );
    assert.equal(qr.headers()["content-type"], "image/png");
    const download = p.waitForEvent("download");
    await p.click("#card-list a[download]:not(.play)");
    const file = path.join(work, "card.html");
    await (await download).saveAs(file);
    await guest.goto(pathToFileURL(file).href);
    await guest.waitForSelector("#intro button");
    await p.goto(host + "checkout/");
    const sample = p.frameLocator("#sample");
    await sample.locator("#wish").waitFor();
    await widths();
    for (const tone of ["iris", "berry", "sage"]) {
      await p.click('#swatches button[value="' + tone + '"]');
      await sample.locator('html[data-tone="' + tone + '"]').waitFor();
    }
    const words = "private-draft </script><b>test</b> $&";
    await p.fill("#recipient", "An");
    await p.fill("#signature", "Thương, Hạ");
    await p.fill("#words", words);
    await sample.locator("#letter").waitFor();
    await p.click("#ideas");
    assert(await p.isVisible("#wish-book .icon:focus"));
    await p.click("#messages button:first-child");
    assert((await p.inputValue("#words")).startsWith(words + "\n\n"));
    await p.fill("#words", words);
    await p.click("#show-preview");
    assert(await p.isVisible("#cake-full .icon:focus"));
    const full = p.frameLocator("#full-scene");
    await full.locator("#letter").waitFor();
    assert.equal(await full.locator("#words").textContent(), words);
    await p.keyboard.press("Escape");
    await p.click("#see-cake");
    await sample.locator("#cake").click();
    await sample.locator("#again").click();
    assert.equal(await sample.locator("#name").textContent(), "An");
    await p.check("#agree");
    await p.click("#purchase-action");
    await p.waitForURL(host + "my-templates/");
    await p.waitForSelector("#card-list input");
    assert.equal(await p.locator("#card-list article").count(), 2);
    const free = await p.locator("#card-list input").first().inputValue();
    await guest.goto(free);
    const frame = guest.frameLocator("iframe");
    await frame.locator('html[data-tone="sage"]').waitFor();
    assert.equal(await frame.locator(".wick").count(), 3);
    assert(
      (await frame.locator("#cake img").evaluate((img) => img.naturalWidth)) >
        0,
    );
    await frame.locator("#wish").click();
    await frame.locator("#letter").waitFor();
    assert.equal(await frame.locator("#words").textContent(), words);
    assert.equal(await frame.locator("#signature").textContent(), "Thương, Hạ");
    await frame.locator("#again").click();
    await frame.locator("#wish").waitFor();
    await guest.close();
    await p.click("#backup-help summary");
    await p.click("#backup");
    await p.waitForSelector("#recovery-key");
    assert.equal((await p.inputValue("#recovery-key")).length, 43);
    assert.deepEqual(errors, []);
    console.log(
      "OK Chrome mobile Studio → SePay → QR, recipient 3D, offline HTML, free cake and recovery",
    );
  } finally {
    await browser.close();
    await close(server);
  }
}
async function run() {
  for (const { source } of routes(undefined, [], true, true).values()) {
    if (!source) continue;
    const copy = path.join(work, source);
    fs.mkdirSync(path.dirname(copy), { recursive: true });
    fs.copyFileSync(path.join("dist", source), copy);
  }
  await build(work, { payments: true, url });
  const sitemap = fs.readFileSync(path.join(site, "sitemap.xml"), "utf8");
  for (const name of ["checkout", "my-templates", "payment"])
    assert(!sitemap.includes(url + name + "/"));
  for (const name of ["preview.json", "order.js", "purchase.js"]) {
    const text = fs.readFileSync(path.join(site, name), "utf8");
    assert(
      !text.includes("of card.photos") && !text.includes("if(card.voice)"),
    );
  }
  await api();
  await require("./publishing.cjs")(work);
  await browserFlow();
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
