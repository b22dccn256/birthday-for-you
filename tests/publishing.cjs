const assert = require("node:assert/strict");
const fs = require("node:fs");
const { DatabaseSync } = require("node:sqlite");
const { randomUUID } = require("node:crypto");
const { ledger, random } = require("../payments/ledger.cjs");
const { hash } = require("../payments/common.cjs");
const { render } = require("../payments/card.cjs");
const themes = require("../src/themes/registry.cjs").themes;
async function run(work) {
  const file = work + "/" + randomUUID() + ".sqlite";
  const provider = {
    mode: "sandbox",
    merchant: "demo",
    origin: "https://shop.example.org/",
  };
  const session = random(),
    email = "test@example.invalid";
  let pin;
  const storage = ledger(file, provider, async (address, code) => {
    assert.equal(address, email);
    pin = code;
  });
  const raw = new DatabaseSync(file);
  try {
    // A paid order recorded by the previous checkout must still work.
    const id = raw
      .prepare("INSERT INTO accounts(session) VALUES(?)")
      .run(hash(session)).lastInsertRowid;
    const legacy = {
      id: "GIONG",
      name: "Lời thương",
      price: 79000,
      photos: 12,
      voice: true,
    };
    raw
      .prepare(
        "INSERT INTO orders(invoice,owner,family,tier,snapshot,amount,created,state,request) VALUES(?,?,'cake-letter-v1','GIONG',?,79000,?,'paid',?)",
      )
      .run("previous", id, JSON.stringify(legacy), Date.now(), randomUUID());
    assert.deepEqual(storage.best(id).plan, legacy);
    assert.equal(storage.offers(id).credits.length, 0);
    await storage.email(session, { email });
    await assert.rejects(storage.email(session, { email, code: "000000" }), {
      status: 400,
    });
    assert.equal(await storage.email(session, { email, code: pin }), session);
    await assert.rejects(storage.email(session, { email, code: pin }), {
      status: 400,
    });
    const browser = random();
    await storage.email(browser, { email });
    const restored = await storage.email(browser, { email, code: pin });
    assert.equal(storage.account(restored), id);
    assert(!storage.account(session));
    for (const t of themes) {
      const data = { card: t.sample, assets: {} };
      assert(render(data, true).length < render(data).length / 2);
      const request = {
        request: randomUUID(),
        input: data,
        expected: 49000,
        tier: "FULL",
        consent: true,
      };
      const { order } = await storage.pub.create(restored, request);
      assert.equal(storage.offers(id).cards.length, 0);
      storage.paid(order.invoice, randomUUID(), randomUUID());
      const [issued] = storage.offers(id).cards;
      assert(issued && issued.invoice === order.invoice);
      storage.pub.remove(id, issued.id);
      assert.throws(() => storage.pub.read(issued.id), { status: 404 });
    }
    const other = random(),
      free = {
        request: randomUUID(),
        input: { name: "An", color: "iris", words: "Sample" },
        expected: 0,
        tier: "FREE",
        consent: true,
      };
    const cake = await storage.pub.create(other, free);
    assert.equal(
      storage.pub.read(cake.id).expires - storage.pub.read(cake.id).issued,
      7 * 86400000,
    );
    const sample = structuredClone(themes[0].sample);
    sample.memories = [{ id: "a", alt: "a", file: "photos/sample.webp" }];
    const photo =
      "data:image/webp;base64," +
      fs.readFileSync("tools/pages/birthday-rose.webp", "base64");
    const draft = {
      input: { card: sample, assets: { "photos/sample.webp": photo } },
      request: randomUUID(),
      tier: "ONE",
      expected: 29000,
      consent: true,
    };
    const { order } = await storage.pub.create(other, draft);
    const saved = raw
      .prepare("SELECT payload FROM publications WHERE invoice=?")
      .get(order.invoice);
    assert(
      JSON.parse(saved.payload).assets["photos/sample.webp"].startsWith(
        "data:image/webp;base64,",
      ),
    );
    storage.pub.purge(Date.now() + 8 * 86400000);
    assert.throws(() => storage.pub.read(cake.id), { status: 404 });
    assert.equal(
      raw
        .prepare(
          "SELECT COUNT(*) n FROM publications WHERE payload IS NOT NULL",
        )
        .get().n,
      0,
    );
    storage.paid(order.invoice, randomUUID(), randomUUID());
    assert.equal(
      storage.offers(storage.account(other)).credits[0].remaining,
      1,
    );
    const late = await storage.pub.create(other, {
      ...draft,
      expected: 0,
      use: order.invoice,
      request: randomUUID(),
    });
    assert(late.id);
    assert.equal(storage.offers(storage.account(other)).credits.length, 0);
    const cancel = await storage.pub.create(other, {
      ...draft,
      request: randomUUID(),
    });
    storage.cancel(cancel.order.invoice);
    assert.equal(
      raw
        .prepare("SELECT payload FROM publications WHERE invoice=?")
        .get(cancel.order.invoice).payload,
      null,
    );
    console.log(
      "OK legacy receipt, email with stub transport, all themes, images, expiry, late payment and cancellation",
    );
  } finally {
    raw.close();
    storage.close();
    fs.unlinkSync(file);
  }
}
module.exports = run;
