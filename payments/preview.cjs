// Local simulation only. Never opens a persistent database or uses merchant keys.
const { application } = require("./server.cjs");
const { random, failure } = require("./ledger.cjs");

function simulation(port = 4177, site) {
  const host = "127.0.0.1:" + port;
  const origin = "http://" + host + "/";
  const secret = random(),
    tickets = new Map(),
    details = new Map();
  const provider = {
    origin,
    mode: "demo",
    merchant: "demo",
    authenticated: (value) => value === secret,
    checkout(row) {
      const ticket = random();
      tickets.set(ticket, { row, expires: Date.now() + 900000 });
      return { action: origin + "api/demo/checkout", fields: { ticket } };
    },
    detail: (invoice) => details.get(invoice),
  };
  async function preview(req, res, route) {
    if (
      req.method !== "POST" ||
      req.headers.host !== host ||
      req.headers.origin !== origin.slice(0, -1)
    )
      throw failure(403, "Chỉ dùng ở máy cục bộ.");
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 512) throw failure(400, "Dữ liệu quá dài.");
    }
    const fields = new URLSearchParams(raw);
    const ticket = fields.get("ticket");
    const entry = tickets.get(ticket);
    if (!entry || entry.expires < Date.now())
      throw failure(400, "Phiên thử đã hết hạn.");
    const { invoice, amount } = entry.row;
    if (route === "/api/demo/checkout") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(`<!doctype html><html lang="vi"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>Thử thanh toán · Birthday For You</title>
        <link rel="icon" href="data:,"><link href="/site.css" rel="stylesheet"><link href="/purchase.css" rel="stylesheet">
        <main class="wrap purchase"><section id="confirmation">
          <strong>Birthday For You · Mô phỏng cục bộ</strong>
          <h1>${amount.toLocaleString("vi-VN")}đ</h1>
          <p id="invoice">${invoice}</p>
          <p id="progress">Bước này mô phỏng cổng SePay. Không chuyển tiền thật.</p>
          <form class="actions" method="POST" action="/api/demo/finish">
            <input type="hidden" name="ticket" value="${ticket}">
            <button class="primary" name="result" value="success">Mô phỏng đã trả tiền</button>
            <button class="play" name="result" value="cancel">Hủy thanh toán</button>
          </form>
        </section></main></html>`);
      return;
    }
    if (route !== "/api/demo/finish") throw failure(404, "Sai địa chỉ.");
    tickets.delete(ticket);
    const success = fields.get("result") === "success";
    const order = {
      id: random(),
      order_invoice_number: invoice,
      order_status: success ? "CAPTURED" : "CANCELLED",
      order_amount: amount + ".00",
      order_currency: "VND",
    };
    const transaction = {
      id: random(),
      transaction_amount: String(amount),
      transaction_status: "APPROVED",
      transaction_currency: "VND",
      transaction_type: "PAYMENT",
    };
    details.set(invoice, {
      ...order,
      transactions: success ? [transaction] : [],
    });
    if (success) {
      const response = await fetch(origin + "api/sepay/ipn", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Secret-Key": secret },
        body: JSON.stringify({
          order,
          transaction,
          notification_type: "ORDER_PAID",
        }),
      });
      if (!response.ok) throw failure(500, "Lỗi kiểm tra IPN mô phỏng.");
    }
    res
      .writeHead(303, {
        Location:
          "/payment/?invoice=" +
          invoice +
          "&result=" +
          (success ? "success" : "cancel"),
      })
      .end();
  }
  return application({ provider, file: ":memory:", preview, site });
}
if (require.main === module)
  simulation().listen(4177, "127.0.0.1", () => {
    console.log(
      "Mô phỏng cục bộ · http://127.0.0.1:4177/shop/ · Không dùng tiền thật.",
    );
  });
module.exports = { simulation };
