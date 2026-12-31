const { randomInt } = require("node:crypto");
const { hash, random, failure } = require("./common.cjs");
function mailer(env) {
  if (!env.SMTP_HOST) return null;
  if (!env.SMTP_USER || !env.SMTP_PASS || !env.SMTP_FROM)
    throw Error("Thiếu cấu hình SMTP.");
  const port = Number(env.SMTP_PORT || 465);
  const transport = require("nodemailer").createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  return (address, code) =>
    transport.sendMail({
      from: env.SMTP_FROM,
      to: { address },
      subject: "Mã xác nhận Birthday For You",
      text:
        "Mã xác nhận của bạn là " +
        code +
        ". Mã có hiệu lực 10 phút. Chỉ nhập tại Birthday For You. Nếu bạn không yêu cầu mã, hãy bỏ qua thư này.",
    });
}
function recovery(db, { send, ensure, account, blocked, atomic }) {
  if (!send) return null;
  db.exec(
    "CREATE TABLE IF NOT EXISTS emails(owner INTEGER PRIMARY KEY REFERENCES accounts(id), address TEXT UNIQUE NOT NULL) STRICT",
  );
  const codes = new Map(),
    recent = [];
  return async (token, { email, code }) => {
    const now = Date.now();
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)
    )
      throw failure(400, "Email không hợp lệ.");
    const address = hash(email.toLowerCase());
    const entry = codes.get(address);
    if (code === undefined) {
      while (recent.length && recent[0] < now - 3600000) recent.shift();
      for (const [key, value] of codes)
        if (now - value.time > 600000) codes.delete(key);
      if (recent.length >= 50 || (entry && now - entry.time < 60000))
        throw failure(429, "Vui lòng đợi trước khi gửi lại mã.");
      recent.push(now);
      const pin = String(randomInt(100000, 1000000));
      codes.set(address, {
        token: hash(token),
        pin: hash(pin),
        time: now,
        attempts: 0,
      });
      try {
        await send(email, pin);
      } catch {
        codes.delete(address);
        throw failure(503, "Chưa gửi được mã. Hãy thử lại sau.");
      }
      return null;
    }
    if (
      !entry ||
      entry.token !== hash(token) ||
      now - entry.time >= 600000 ||
      ++entry.attempts > 5 ||
      typeof code !== "string" ||
      hash(code) !== entry.pin
    )
      throw failure(400, "Mã đã hết hạn hoặc không đúng.");
    codes.delete(address);
    return atomic(() => {
      const existing = db
        .prepare("SELECT owner FROM emails WHERE address=?")
        .get(address);
      const current = account(token);
      if (existing) {
        if (existing.owner === current) return token;
        if (
          current &&
          (blocked(current) ||
            db.prepare("SELECT 1 FROM emails WHERE owner=?").get(current))
        )
          throw failure(
            409,
            "Hãy mở email này từ hồ sơ trình duyệt chưa có thiệp để tránh mất quyền.",
          );
        const next = random();
        db.prepare(
          "UPDATE accounts SET session=?,recovery=NULL WHERE id=?",
        ).run(hash(next), existing.owner);
        return next;
      }
      const id = ensure(token);
      if (db.prepare("SELECT 1 FROM emails WHERE owner=?").get(id))
        throw failure(409, "Trình duyệt đã liên kết email khác.");
      db.prepare("INSERT INTO emails(owner,address) VALUES(?,?)").run(
        id,
        address,
      );
      return token;
    });
  };
}
module.exports = { mailer, recovery };
