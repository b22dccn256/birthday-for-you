const { createHmac, timingSafeEqual } = require("node:crypto");

// One-time Payment Gateway API, not the bank-transactions webhook API.
function gateway(env, request = fetch) {
  const {
    SEPAY_ENV: mode = "sandbox",
    SEPAY_MERCHANT_ID: merchant,
    SEPAY_SECRET_KEY: secret,
    SEPAY_IPN_SECRET: ipn,
    STOREFRONT_URL: host,
  } = env;
  const origin = host?.replace(/\/?$/, "/");
  if (
    !["production", "sandbox"].includes(mode) ||
    !/^https:\/\/[a-zA-Z0-9.-]+\/$/.test(origin || "") ||
    !/^[\w-]+$/.test(merchant || "") ||
    !secret ||
    !ipn ||
    ipn === secret ||
    (mode === "production" && secret.startsWith("spsk_test_")) ||
    (mode === "sandbox" && secret.startsWith("spsk_live_"))
  )
    throw Error(
      "Kiểm tra STOREFRONT_URL và thông tin Cổng thanh toán SePay trong .env.",
    );
  const suffix = mode === "sandbox" ? "-sandbox" : "";
  const action = `https://pay${suffix}.sepay.vn/v1/checkout/init`;
  const api = `https://pgapi${suffix}.sepay.vn/v1/order/detail/`;
  return {
    mode,
    origin,
    merchant,
    authenticated(value) {
      if (!value) return false;
      const given = Buffer.from(value),
        expected = Buffer.from(ipn);
      return (
        given.length === expected.length && timingSafeEqual(given, expected)
      );
    },
    checkout(order) {
      const target = origin + "payment/?invoice=" + order.invoice + "&result=";
      // SePay requires this order in both the signing input and POST form.
      const signed = {
        order_amount: String(order.amount),
        merchant,
        currency: "VND",
        operation: "PURCHASE",
        order_description:
          "Birthday For You " + order.tier + " " + order.invoice,
        order_invoice_number: order.invoice,
        success_url: target + "success",
        error_url: target + "error",
        cancel_url: target + "cancel",
      };
      const payload = Object.entries(signed)
        .map(([key, val]) => key + "=" + val)
        .join(",");
      const signature = createHmac("sha256", secret)
        .update(payload)
        .digest("base64");
      return { action, fields: { ...signed, lang: "vi", signature } };
    },
    async detail(invoice) {
      const response = await request(api + encodeURIComponent(invoice), {
        headers: {
          Authorization:
            "Basic " + Buffer.from(merchant + ":" + secret).toString("base64"),
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(5500),
        redirect: "error",
      });
      if (response.status === 404) return null;
      if (!response.ok) throw Error("Lỗi tra cứu SePay");
      return (await response.json()).data;
    },
  };
}

function exact(value, amount) {
  return (
    value === amount ||
    (typeof value === "string" &&
      new RegExp("^" + amount + "(?:\\.0{1,2})?$").test(value))
  );
}
function matchOrder(data, local) {
  return (
    data?.order_invoice_number === local.invoice &&
    data.order_currency === "VND" &&
    exact(data.order_amount, local.amount) &&
    typeof data.id === "string" &&
    data.id.length > 0
  );
}
function approved(tx, local) {
  return (
    typeof tx?.id === "string" &&
    tx.id.length > 0 &&
    tx.transaction_type === "PAYMENT" &&
    tx.transaction_status === "APPROVED" &&
    tx.transaction_currency === "VND" &&
    exact(tx.transaction_amount, local.amount)
  );
}
module.exports = { gateway, matchOrder, approved };
