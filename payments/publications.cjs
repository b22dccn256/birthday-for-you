const { randomBytes } = require("node:crypto");
const { services } = require("../shop/catalog.json");
const { normalize, render, allowed } = require("./card.cjs");
const { random, hash, failure } = require("./common.cjs");
const DAY = 86400000;
const family = "publish-v1";
const nonce =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const reject = () => {
  throw failure(
    409,
    "Đơn hoặc số lượt đã thay đổi. Kiểm tra Thiệp của tôi trước khi trả tiền lại.",
  );
};
function publications(db, { provider, atomic, ensure, find, account }) {
  db.exec("PRAGMA secure_delete=ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS publications(
      id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id),
      request TEXT NOT NULL, digest TEXT NOT NULL, invoice TEXT REFERENCES orders(invoice),
      tier TEXT NOT NULL, created INTEGER NOT NULL, payload TEXT,
      scheduled INTEGER NOT NULL, issued INTEGER, expires INTEGER, opened INTEGER, referred INTEGER,
      UNIQUE(owner,request)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS pub_invoice ON publications(invoice);
    CREATE INDEX IF NOT EXISTS pub_expiry ON publications(expires);
    CREATE TABLE IF NOT EXISTS counters(day TEXT NOT NULL,action TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,action)) STRICT;
  `);
  const live = provider.mode === "production";
  const packAvailable =
    !live ||
    allowed.length === require("../src/themes/registry.cjs").themes.length;
  function track(action) {
    db.prepare(
      "INSERT INTO counters VALUES(date('now','+7 hours'),?,1) ON CONFLICT(day,action) DO UPDATE SET n=n+1",
    ).run(action);
  }
  function purge(now = Date.now()) {
    db.prepare(
      "UPDATE publications SET payload=NULL WHERE payload IS NOT NULL AND (expires<=? OR (issued IS NULL AND created<=?))",
    ).run(now, now - DAY);
  }
  purge();
  const timer = setInterval(purge, 3600000);
  timer.unref();
  const creditSql = `SELECT o.invoice,o.paid_at,o.snapshot, COUNT(p.issued) AS used
      FROM orders o LEFT JOIN publications p ON p.invoice=o.invoice
      WHERE o.owner=? AND o.family=? AND o.state='paid'
      GROUP BY o.invoice ORDER BY o.paid_at`;
  function credits(owner, now = Date.now()) {
    if (!owner) return [];
    return db
      .prepare(creditSql)
      .all(owner, family)
      .map((row) => {
        const plan = JSON.parse(row.snapshot);
        const date = new Date(row.paid_at);
        date.setUTCFullYear(date.getUTCFullYear() + 1);
        return {
          invoice: row.invoice,
          expires: date.getTime(),
          remaining: plan.uses - row.used,
          plan,
        };
      })
      .filter((c) => c.remaining > 0 && c.expires > now);
  }
  function list(owner) {
    const cards = owner
      ? db
          .prepare(
            `SELECT id,tier,invoice,scheduled,issued,expires,opened,
      coalesce(json_extract(payload,'$.card.recipient'),json_extract(payload,'$.name')) AS recipient
      FROM publications WHERE owner=? AND payload IS NOT NULL AND issued IS NOT NULL AND expires>? ORDER BY issued DESC`,
          )
          .all(owner, Date.now())
      : [];
    const pending = owner
      ? db
          .prepare(
            "SELECT o.invoice,o.amount,o.tier FROM orders o JOIN publications p ON o.invoice=p.invoice WHERE o.owner=? AND o.state='pending' AND p.payload IS NOT NULL AND p.created>? ORDER BY o.created DESC",
          )
          .all(owner, Date.now() - DAY)
      : [];
    return {
      plans: services,
      allowed: live ? allowed : null,
      packAvailable,
      credits: credits(owner),
      pending,
      cards: cards.map((c) => ({
        ...c,
        url: provider.origin + "g/" + c.id,
        download: c.invoice
          ? JSON.parse(find(c.invoice).snapshot).download
          : false,
      })),
    };
  }
  function issue(id, plan, now) {
    const ends = new Date(now);
    if (plan.days === 365) ends.setUTCFullYear(ends.getUTCFullYear() + 1);
    else ends.setTime(now + DAY * plan.days);
    if (
      db
        .prepare(
          "UPDATE publications SET issued=?,expires=? WHERE id=? AND issued IS NULL AND payload IS NOT NULL",
        )
        .run(now, ends.getTime(), id).changes
    )
      track("issued");
  }
  function settle(row) {
    if (row.family !== family) return;
    const first = db
      .prepare(
        "SELECT id FROM publications WHERE invoice=? AND issued IS NULL AND payload IS NOT NULL",
      )
      .get(row.invoice);
    if (first) issue(first.id, JSON.parse(row.snapshot), Date.now());
    // A late payment after draft cleanup is still usable as credit.
    track("paid");
  }
  const invalidate = (invoice) =>
    db
      .prepare("UPDATE publications SET payload=NULL WHERE invoice=?")
      .run(invoice);
  const hasData = (owner) =>
    owner &&
    (db
      .prepare(
        "SELECT 1 FROM publications WHERE owner=? AND payload IS NOT NULL",
      )
      .get(owner) ||
      credits(owner).length);
  function duplicate(owner, request, digest) {
    const old =
      owner &&
      db
        .prepare(
          "SELECT id,digest,invoice,issued,payload IS NULL AS gone FROM publications WHERE owner=? AND request=?",
        )
        .get(owner, request);
    if (!old) return null;
    if (old.digest !== digest || old.gone) reject();
    if (old.issued) return { id: old.id };
    const row = find(old.invoice);
    if (row.state !== "pending") reject();
    return { order: row };
  }
  async function create(token, body) {
    const { tier, expected, request, input, use, scheduled = 0 } = body;
    const plan = services.find((p) => p.id === tier);
    if (
      !plan ||
      typeof request !== "string" ||
      !nonce.test(request) ||
      !input ||
      body.consent !== true
    )
      throw failure(400, "Chọn gói, kiểm tra thiệp và xác nhận quyền chia sẻ.");
    if (
      use !== undefined &&
      (typeof use !== "string" || !/^BFY[A-F0-9]{20}$/.test(use))
    )
      reject();
    if ((use ? 0 : plan.price) !== expected || (use && !plan.price)) reject();
    if (tier === "PACK" && !packAvailable && !use)
      throw failure(403, "Bộ 3 đang chờ duyệt quyền thương mại.");
    const digest = hash(JSON.stringify([tier, input, use, scheduled]));
    const ownerBefore = account(token);
    const replay = duplicate(ownerBefore, request, digest);
    if (replay) return replay;
    if (
      !Number.isSafeInteger(scheduled) ||
      (scheduled &&
        (!plan.download ||
          scheduled <= Date.now() ||
          scheduled > Date.now() + DAY * 364))
    )
      throw failure(
        400,
        "Hãy hẹn giờ trong vòng 364 ngày tới với gói Trọn vẹn hoặc Bộ 3.",
      );
    const data = await normalize(input, plan, live);
    const payload = JSON.stringify(data);
    if (Buffer.byteLength(payload) > 16000000)
      throw failure(
        413,
        "Thiệp quá lớn. Hãy giảm dung lượng ảnh hoặc lời thoại.",
      );
    return atomic(() => {
      const now = Date.now();
      if (ownerBefore && account(token) !== ownerBefore) reject();
      const owner = ensure(token);
      const existing = duplicate(owner, request, digest);
      if (existing) return existing;
      if (
        db
          .prepare(
            "SELECT COUNT(*) n FROM publications WHERE owner=? AND created>?",
          )
          .get(owner, now - 60000).n >= 5
      )
        throw failure(429, "Vui lòng đợi một phút trước khi tạo thêm thiệp.");
      let invoice = null,
        terms = plan;
      if (use) {
        const credit = credits(owner, now).find((c) => c.invoice === use);
        if (!credit || credit.plan.id !== tier) reject();
        terms = credit.plan;
        if (
          data.card.memories.length > terms.photos ||
          (data.card.voice && !terms.voice) ||
          (scheduled && !terms.download)
        )
          reject();
        invoice = use;
      } else if (plan.price > 0) {
        invoice = "BFY" + randomBytes(10).toString("hex").toUpperCase();
        db.prepare(
          `INSERT INTO orders(invoice,owner,family,tier,snapshot,amount,created,state,request)
          VALUES (?,?,?,?,?,?,?,'pending',?)`,
        ).run(
          invoice,
          owner,
          family,
          tier,
          JSON.stringify(plan),
          plan.price,
          now,
          request,
        );
      }
      const id = random();
      db.prepare(
        "INSERT INTO publications(id,owner,request,digest,invoice,tier,created,payload,scheduled) VALUES(?,?,?,?,?,?,?,?,?)",
      ).run(id, owner, request, digest, invoice, tier, now, payload, scheduled);
      if (invoice && !use) return { order: find(invoice) };
      issue(id, terms, now);
      return { id };
    });
  }
  function read(id, owner) {
    const item = db
      .prepare(
        "SELECT * FROM publications WHERE id=? AND issued IS NOT NULL AND expires>? AND payload IS NOT NULL",
      )
      .get(id, Date.now());
    if (!item || (owner !== undefined && item.owner !== owner))
      throw failure(404, "Thiệp không còn khả dụng.");
    if (item.invoice && find(item.invoice).state !== "paid")
      throw failure(404, "Thiệp đã bị thu hồi.");
    return item;
  }
  function download(owner, id) {
    const row = read(id, owner || 0);
    if (!row.invoice || !JSON.parse(find(row.invoice).snapshot).download)
      throw failure(403, "Gói này không bao gồm tải HTML.");
    return render(JSON.parse(row.payload));
  }
  function remove(owner, id) {
    if (
      !owner ||
      !db
        .prepare(
          "UPDATE publications SET payload=NULL WHERE owner=? AND id=? AND issued IS NOT NULL AND payload IS NOT NULL",
        )
        .run(owner, id).changes
    )
      throw failure(404, "Không tìm thấy thiệp.");
    return { success: true };
  }
  function discard(owner, invoice) {
    // Keep the receipt for reconciliation. A payment arriving later becomes credit.
    if (
      !owner ||
      !db
        .prepare(
          "UPDATE publications SET payload=NULL WHERE owner=? AND invoice=? AND issued IS NULL AND payload IS NOT NULL",
        )
        .run(owner, invoice).changes
    )
      throw failure(409, "Đơn đã thay đổi. Hãy tải lại Thiệp của tôi.");
    return { success: true };
  }
  function mark(id, action) {
    const field = action === "opened" ? "opened" : "referred";
    if (
      db
        .prepare(
          "UPDATE publications SET " +
            field +
            "=? WHERE id=? AND " +
            field +
            " IS NULL",
        )
        .run(Date.now(), id).changes
    )
      track(action);
  }
  return {
    create,
    list,
    read,
    mark,
    download,
    remove,
    discard,
    invalidate,
    settle,
    track,
    hasData,
    purge,
    stop: () => clearInterval(timer),
  };
}
module.exports = { publications, family };
