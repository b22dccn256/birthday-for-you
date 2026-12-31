// Local, aggregate reporting. Do not expose the ledger via a public HTTP route.
const path = require("node:path");
const fs = require("node:fs");
const { DatabaseSync } = require("node:sqlite");
const mode = process.env.SEPAY_ENV || "sandbox";
if (!["production", "sandbox"].includes(mode)) throw Error("Sai môi trường.");
const file = path.resolve(
  process.env.PAYMENT_DATA_DIR || "payment-data",
  mode + ".sqlite",
);
if (!fs.existsSync(file))
  throw Error("Chưa có sổ đơn. Hãy chạy máy chủ một lần.");
const db = new DatabaseSync(file, { readOnly: true });
try {
  console.log("SePay · " + mode + " · Ngày theo giờ Việt Nam");
  if (
    db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='counters'",
      )
      .get()
  ) {
    const rows = new Map();
    for (const row of db
      .prepare("SELECT * FROM counters ORDER BY day DESC")
      .all()) {
      if (!rows.has(row.day)) rows.set(row.day, { day: row.day });
      rows.get(row.day)[row.action] = row.n;
    }
    console.table([...rows.values()]);
  }
  console.table(
    db
      .prepare(
        `SELECT date(paid_at/1000,'unixepoch','+7 hours') AS day,tier,COUNT(*) AS orders,
 sum(amount) AS gross_vnd FROM orders WHERE family='publish-v1' AND state='paid' GROUP BY day,tier ORDER BY day DESC`,
      )
      .all(),
  );
} finally {
  db.close();
}
