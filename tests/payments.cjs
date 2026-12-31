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
    const order = { request: randomUUID(), tier: "ANH", expected: 49000 };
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
      "order_amount=49000,merchant=shop-001,currency=VND,operation=PURCHASE,order_description=Birthday For You ANH " +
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
    const opened = await call("api/template", owner);
    assert.equal(opened.plan.id, "ANH");
    assert.match(opened.shell, /card\.photos\.slice\(0,6\)/);
    assert(!opened.shell.includes("if(card.voice)"));
    await call("api/template", other, null, 403);
    await call("api/checkout", owner, { ...order, request: randomUUID() }, 409);
    await close(server);
    assert.throws(() => application({ provider: prod, site, file }));
    server = application({ provider, site, file });
    await listen(server);
    const plans = (await call("api/offers", owner)).plans;
    assert.deepEqual(
      plans.map((p) => p.due),
      [0, 0, 30000],
    );
    const upgrade = await call("api/checkout", owner, {
      tier: "GIONG",
      expected: 30000,
      request: randomUUID(),
    });
    const second = payment(upgrade);
    records.set(upgrade.invoice, {
      ...second,
      transaction: { ...second.transaction, id: receipt.transaction.id },
    });
    await notify(records.get(upgrade.invoice), 409);
    records.set(upgrade.invoice, second);
    // No IPN. The return page reconciles against an independent order lookup.
    assert.equal(
      (await call("api/orders/" + upgrade.invoice, owner, {})).granted,
      true,
    );
    assert(
      (await call("api/template", owner)).shell.includes("if(card.voice)"),
    );
    const old = (await call("api/backup", owner, {})).code;
    const { code } = await call("api/backup", owner, {});
    await call("api/restore", other, { code: old }, 400);
    const next = (await call("api/restore", other, { code })).cookie.split(
      ";",
    )[0];
    await call("api/restore", other, { code }, 400);
    await call("api/template", owner, null, 403);
    assert.equal((await call("api/template", next)).plan.id, "GIONG");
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
    assert.equal(
      (await call("api/orders/" + upgrade.invoice, next)).granted,
      false,
    );
    await call("api/template", next, null, 403);
    console.log(
      "OK SePay signing, isolated orders, verification, duplicate events, missed IPN, persistence, upgrade, recovery and void",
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
        req.postData()?.includes("private-draft")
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
    await p.waitForSelector("#purchase-action:enabled");
    await widths();
    assert.equal(await p.inputValue("#tier"), "ANH");
    await p.click("#purchase-action");
    await p.click("[value=cancel]");
    await p.waitForFunction(() =>
      document.querySelector("#progress")?.textContent.includes("đã hủy"),
    );
    await p.goto(p.url().replace("result=cancel", "result=success"));
    await p.waitForFunction(() =>
      document.querySelector("#progress")?.textContent.includes("đã hủy"),
    );
    await p.goto(host + "my-templates/");
    await p.waitForSelector("#empty-account");
    await p.goto(host + "checkout/?plan=ANH");
    const words = "private-draft </script><b>test</b> $&";
    await p.fill("#recipient", "An");
    await p.fill("#words", words);
    await p.click("#purchase-action");
    await p.click("[value=success]");
    await p.waitForURL(host + "my-templates/");
    await p.waitForSelector("#photos");
    assert.equal(await p.inputValue("#words"), words);
    assert(await p.isHidden("#voice"));
    await widths();
    await p.setInputFiles(
      "#photos",
      Array(7).fill("tools/pages/birthday-rose.webp"),
    );
    await p.click("#purchase-action");
    await p.waitForSelector("#feedback:not(:empty)");
    assert.match(await p.textContent("#feedback"), /tối đa 6 ảnh/);
    await p.setInputFiles("#photos", "tools/pages/birthday-rose.webp");
    const download = p.waitForEvent("download");
    await p.click("#purchase-action");
    const file = path.join(work, "card.html");
    await (await download).saveAs(file);
    const card = await browser.newPage();
    card.setDefaultTimeout(4000);
    await card.goto(pathToFileURL(file).href);
    await card.click("#wish");
    await card.waitForSelector("#memories img");
    assert.equal(await card.textContent("#words"), words);
    await card.close();
    await p.click("#upgrade");
    await p.waitForFunction(
      () =>
        document.querySelector("#self .featured strong")?.textContent ===
        "Đã mua",
    );
    assert.match(
      await p.textContent("#self .plan:last-child strong"),
      /30\.000/,
    );
    await p.click("#self .plan:last-child a");
    await p.waitForSelector("#purchase-action:enabled");
    assert.match(await p.textContent("#balance"), /30\.000/);
    await p.click("#purchase-action");
    await p.click("[value=success]");
    await p.waitForURL(host + "my-templates/");
    await p.waitForSelector("#voice");
    await p.click("#backup-help summary");
    await p.click("#backup");
    await p.waitForSelector("#recovery-key");
    assert.equal((await p.inputValue("#recovery-key")).length, 43);
    assert.deepEqual(errors, []);
    console.log(
      "OK Chrome checkout, cancel, redirect, local draft, offline card with image, upgrade, recovery UI and mobile layout",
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
  await browserFlow();
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
