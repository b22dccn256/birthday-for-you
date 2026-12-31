const fs = require("node:fs");
const path = require("node:path");
const { createServer } = require("../tools/pages/serve.cjs");
const { cardForPlan } = require("../shop/build.cjs");
const { gateway, matchOrder, approved } = require("./sepay.cjs");
const { ledger, failure, random } = require("./ledger.cjs");
const root = path.resolve(__dirname, "../dist/checkout");

async function jsonBody(req) {
  if (
    req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw failure(415, "Cần dữ liệu JSON.");
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 32768) throw failure(413, "Dữ liệu quá lớn.");
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {}
  throw failure(400, "Dữ liệu không hợp lệ.");
}

function application({ provider, file, site = root, preview }) {
  if (!fs.existsSync(path.join(site, "payment/index.html")))
    throw Error("Hãy chạy npm run payments:build trước.");
  const storage = ledger(file, provider);
  const shells = new Map();
  const secure = provider.origin.startsWith("https://");
  const cookie = secure ? "__Host-bfy" : "bfy_demo";
  const expectedOrigin = new URL(provider.origin).origin;
  const setSession = (res, token) =>
    res.setHeader(
      "Set-Cookie",
      cookie +
        "=" +
        token +
        "; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000" +
        (secure ? "; Secure" : ""),
    );

  async function reconcile(row, ipn) {
    if (row.state === "void") return;
    if (!ipn && !storage.claimCheck(row.invoice)) return;
    let data;
    try {
      data = await provider.detail(row.invoice);
    } catch {
      throw failure(503, "Chưa kết nối được SePay. Hãy kiểm tra lại sau.");
    }
    if (!data && !ipn) return;
    if (!matchOrder(data, row) || (ipn && data.id !== ipn.order.id))
      throw failure(409, "SePay chưa xác nhận đúng đơn và số tiền.");
    if (data.order_status === "CANCELLED" && !ipn) {
      storage.cancel(row.invoice);
      return;
    }
    if (data.order_status !== "CAPTURED" || !Array.isArray(data.transactions)) {
      if (ipn) throw failure(503, "Giao dịch đang được đối soát.");
      return;
    }
    const tx = data.transactions.find(
      (t) => approved(t, row) && (!ipn || t.id === ipn.transaction.id),
    );
    if (!tx) throw failure(409, "Không có giao dịch khớp.");
    storage.paid(row.invoice, data.id, tx.id);
  }
  async function ipn(req) {
    if (!provider.authenticated(req.headers["x-secret-key"]))
      throw failure(401, "IPN không hợp lệ.");
    const body = await jsonBody(req);
    const invoice = body.order?.order_invoice_number;
    if (typeof invoice !== "string") throw failure(400, "Thiếu mã đơn.");
    const row = storage.find(invoice);
    if (!row) throw failure(404, "Không có đơn.");
    if (!matchOrder(body.order, row)) throw failure(409, "Sai thông tin đơn.");
    if (body.notification_type === "TRANSACTION_VOID") {
      storage.revoke(invoice, body.order.id);
    } else if (body.notification_type === "ORDER_PAID") {
      if (
        body.order.order_status !== "CAPTURED" ||
        !approved(body.transaction, row)
      )
        throw failure(409, "Giao dịch chưa hợp lệ.");
      if (row.state === "paid")
        storage.paid(invoice, body.order.id, body.transaction.id);
      else await reconcile(row, body);
    } else throw failure(400, "Loại thông báo không được hỗ trợ.");
    return { success: true };
  }
  async function handle(req, res, route) {
    const post = req.method === "POST";
    if (route === "/api/sepay/ipn" && post) return ipn(req);
    if (req.method !== "GET" && !post)
      throw failure(405, "Phương thức không hợp lệ.");
    if (post && req.headers.origin !== expectedOrigin)
      throw failure(403, "Nguồn yêu cầu không hợp lệ.");
    const token = (req.headers.cookie || "")
      .split(/;\s*/)
      .find((s) => s.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
    const session = /^[\w-]{43}$/.test(token || "") ? token : null;
    const owner = storage.account(session);
    if (!post && route === "/api/offers") {
      if (!session) setSession(res, random());
      return { ...storage.offers(owner), mode: provider.mode };
    }
    if (!session)
      throw failure(
        401,
        "Mở bằng trình duyệt đã thanh toán hoặc khôi phục quyền sử dụng.",
      );
    const body = post && (await jsonBody(req));
    if (post && route === "/api/checkout") {
      const row = storage.create(session, body);
      return { invoice: row.invoice, ...provider.checkout(row) };
    }
    if (post && route === "/api/backup")
      return { code: storage.backup(session) };
    if (post && route === "/api/restore") {
      setSession(res, storage.restore(session, body.code));
      return { success: true };
    }
    if (!post && route === "/api/template") {
      const access = storage.best(owner);
      if (!access) throw failure(403, "Chưa có quyền sử dụng mẫu.");
      const key = JSON.stringify(access.plan);
      if (!shells.has(key)) shells.set(key, cardForPlan(access.plan));
      return { ...access, shell: shells.get(key) };
    }
    const match = route.match(/^\/api\/orders\/(BFY[A-F0-9]{20})$/);
    if (match) {
      let row = storage.find(match[1]);
      if (!row || row.owner !== owner)
        throw failure(404, "Không tìm thấy đơn trong trình duyệt này.");
      if (post && row.state === "pending") {
        await reconcile(row);
        row = storage.find(row.invoice);
      }
      const { invoice, tier, amount, state } = row;
      return { invoice, tier, amount, state, granted: storage.valid(row) };
    }
    throw failure(404, "Không tìm thấy.");
  }
  async function api(req, res, route) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    try {
      if (preview && route.startsWith("/api/demo/"))
        return await preview(req, res, route);
      const data = await handle(req, res, route);
      res.end(JSON.stringify(data));
    } catch (e) {
      if (!e.status) console.error("Payment error", e.code || "internal");
      res
        .writeHead(e.status || 500)
        .end(
          JSON.stringify({
            error: e.status ? e.message : "Hệ thống đang bận. Hãy thử lại sau.",
          }),
        );
    }
  }
  const server = createServer(site, api);
  server.on("close", () => storage.close());
  return server;
}
if (require.main === module) {
  const provider = gateway(process.env);
  const folder = path.resolve(process.env.PAYMENT_DATA_DIR || "payment-data");
  const dist = path.resolve(__dirname, "../dist");
  if (folder === dist || folder.startsWith(dist + path.sep))
    throw Error("Không đặt dữ liệu thanh toán trong dist.");
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  const file = path.join(folder, provider.mode + ".sqlite");
  const port = Number(process.env.PORT || 4176);
  application({ provider, file }).listen(
    port,
    process.env.HOST || "127.0.0.1",
    () => {
      console.log("Birthday For You · SePay", provider.mode, "·", port);
    },
  );
}
module.exports = { application, root };
