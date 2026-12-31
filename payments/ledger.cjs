const { DatabaseSync } = require("node:sqlite");

const { publications, family: publishing } = require("./publications.cjs");
const { failure, hash, random } = require("./common.cjs");
// Preserve previously purchased cake plans from immutable receipts.
const family = "cake-letter-v1";
const legacy = ["THU", "ANH", "GIONG"];
function ledger(file, provider, send) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS installation (id INTEGER PRIMARY KEY CHECK(id=1), scope TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY, session TEXT UNIQUE NOT NULL, recovery TEXT UNIQUE
    ) STRICT;
    CREATE TABLE IF NOT EXISTS orders (
      invoice TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id),
      family TEXT NOT NULL, tier TEXT NOT NULL, snapshot TEXT NOT NULL,
      amount INTEGER NOT NULL CHECK(amount>0), previous TEXT REFERENCES orders(invoice),
      created INTEGER NOT NULL, checked INTEGER NOT NULL DEFAULT 0,
      state TEXT NOT NULL CHECK(state IN ('pending','paid','void','cancelled')),
      remote TEXT UNIQUE, tx TEXT UNIQUE, paid_at INTEGER, revoked_at INTEGER,
      request TEXT NOT NULL, UNIQUE(owner, request)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS by_owner ON orders(owner, family, created);
  `);
  const scope = provider.mode + ":" + provider.merchant;
  db.prepare("INSERT OR IGNORE INTO installation VALUES(1,?)").run(scope);
  if (db.prepare("SELECT scope FROM installation").get().scope !== scope) {
    db.close();
    throw Error("Cơ sở dữ liệu thuộc môi trường hoặc đơn vị SePay khác.");
  }
  function atomic(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  const find = (invoice) =>
    db.prepare("SELECT * FROM orders WHERE invoice=?").get(invoice);
  const account = (token) =>
    token &&
    db.prepare("SELECT id FROM accounts WHERE session=?").get(hash(token))?.id;
  function ensure(token) {
    if (!token) throw failure(401, "Hãy cho phép cookie và tải lại trang.");
    db.prepare("INSERT OR IGNORE INTO accounts(session) VALUES(?)").run(
      hash(token),
    );
    return account(token);
  }
  // Recompute the entire paid chain. A voided base payment also invalidates
  // upgrades bought at a discount, without deleting the underlying receipts.
  function valid(row) {
    if (!row || row.state !== "paid") return false;
    if (row.family === publishing) return true;
    if (row.family !== family) return false;
    if (!row.previous) return true;
    const parent = find(row.previous);
    return parent?.owner === row.owner && valid(parent);
  }
  function best(owner) {
    if (!owner) return null;
    const paid = db
      .prepare(
        "SELECT * FROM orders WHERE owner=? AND family=? AND state='paid' ORDER BY created DESC",
      )
      .all(owner, family);
    let best = null;
    for (const row of paid) {
      const level = legacy.indexOf(row.tier);
      if (level > (best?.level ?? -1) && valid(row))
        best = { level, invoice: row.invoice, plan: JSON.parse(row.snapshot) };
    }
    return best;
  }
  const pub = publications(db, { provider, atomic, ensure, find, account });
  function offers(owner) {
    const listings = pub.list(owner);
    return { ...listings, current: best(owner), latest: listings.pending[0] };
  }
  function paid(invoice, remote, tx) {
    return atomic(() => {
      const row = find(invoice);
      if (row.state === "void") return;
      if (row.state === "paid") {
        if (row.remote !== remote || row.tx !== tx)
          throw failure(409, "Giao dịch không khớp.");
        return;
      }
      if (
        db
          .prepare("SELECT 1 FROM orders WHERE remote=? OR tx=?")
          .get(remote, tx)
      )
        throw failure(409, "Giao dịch đã được dùng.");
      db.prepare(
        "UPDATE orders SET state='paid',remote=?,tx=?,paid_at=? WHERE invoice=?",
      ).run(remote, tx, Date.now(), invoice);
      pub.settle(row);
    });
  }
  function revoke(invoice, remote) {
    return atomic(() => {
      const result = db
        .prepare(
          "UPDATE orders SET state='void',remote=?, revoked_at=COALESCE(revoked_at,?) WHERE invoice=? AND (remote IS NULL OR remote=?)",
        )
        .run(remote, Date.now(), invoice, remote);
      if (!result.changes) throw failure(409, "Đơn bị hủy không khớp.");
      pub.invalidate(invoice);
    });
  }
  function backup(token) {
    const id = ensure(token);
    const key = random();
    db.prepare("UPDATE accounts SET recovery=? WHERE id=?").run(hash(key), id);
    return key;
  }
  function restore(token, code) {
    if (typeof code !== "string" || !/^[a-zA-Z0-9_-]{43}$/.test(code))
      throw failure(400, "Mã khôi phục không hợp lệ.");
    const next = random();
    if (best(account(token)) || pub.hasData(account(token)))
      throw failure(
        409,
        "Trình duyệt này đã có mẫu. Dùng hồ sơ trình duyệt khác để khôi phục.",
      );
    const result = db
      .prepare("UPDATE accounts SET session=?, recovery=NULL WHERE recovery=?")
      .run(hash(next), hash(code));
    if (!result.changes)
      throw failure(400, "Mã khôi phục không hợp lệ hoặc đã dùng.");
    return next;
  }
  return {
    email: require("./recovery.cjs").recovery(db, {
      send,
      ensure,
      account,
      atomic,
      blocked: (id) => best(id) || pub.hasData(id),
    }),
    pub,
    account,
    offers,
    find,
    best,
    valid,
    paid,
    revoke,
    backup,
    restore,
    claimCheck(invoice) {
      const now = Date.now();
      return db
        .prepare(
          "UPDATE orders SET checked=? WHERE invoice=? AND checked<? AND state='pending'",
        )
        .run(now, invoice, now - 10000).changes;
    },
    cancel(invoice) {
      if (
        db
          .prepare(
            "UPDATE orders SET state='cancelled' WHERE invoice=? AND state='pending'",
          )
          .run(invoice).changes
      )
        pub.invalidate(invoice);
    },
    close() {
      pub.stop();
      db.close();
    },
  };
}
module.exports = { ledger, failure, random };
