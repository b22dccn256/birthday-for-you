const fs = require("node:fs");
const path = require("node:path");
const { renderSite } = require("./render.cjs");
const { inside } = require("../../src/template-engine/asset-resolver.cjs");
const { base, routes } = require("./routes.cjs");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
function redirect(from, to, origin) {
  const target = "../".repeat(from.split("/").length - 1) + to;
  return `<!doctype html><html lang="vi"><meta charset="utf-8">
    <meta name="robots" content="noindex"><meta name="viewport" content="width=device-width">
    <title>Đang chuyển trang · Birthday For You</title>
    ${origin ? `<link rel="canonical" href="${origin + to}">` : ""}
    <script>
      const url = new URL("${target}", location.href);
      url.search = location.search;
      if (!url.hash) url.hash = location.hash;
      location.replace(url.href);
    </script>
    <noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
    <a href="${target}">Mở trang mới</a></html>`;
}

async function build(
  dist,
  { payments = false, storefront = payments, url = "" } = {},
) {
  if (payments && url && !url.endsWith("/")) url += "/";
  if (payments && !storefront)
    throw Error("Thanh toán chỉ dùng cho cửa hàng riêng.");
  if (payments && url && !/^https:\/\/[a-zA-Z0-9.-]+\/$/.test(url))
    throw Error("Cửa hàng SePay cần địa chỉ HTTPS ở gốc tên miền.");
  const pages = routes(undefined, undefined, storefront, payments);
  const site = path.join(
    dist,
    payments ? "checkout" : storefront ? "storefront" : "pages",
  );
  const origin = storefront ? url : base;
  if (url && !/^https:\/\/[\w.-]+(:\d+)?\/(?:[\w-]+\/)*$/.test(url))
    throw Error("STOREFRONT_URL phải là URL HTTPS có dấu / ở cuối.");
  function out(name, data) {
    const file = path.join(site, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
  }
  // Always start with an empty publication directory, including after a card is removed.
  if (fs.existsSync(site)) {
    if (!fs.existsSync(path.join(site, ".generated")))
      throw Error("Thư mục không thuộc pages:build");
    fs.rmSync(site, { recursive: true });
  }
  out(".generated", "pages:build");
  await renderSite({ pages, origin, storefront, storeUrl: url, out, payments });
  for (const [route, page] of pages) {
    const dest = route + "index.html";
    if (page.to) out(dest, redirect(route, page.to, origin));
    else if (page.source) {
      const source = inside(dist, page.source);
      if (page.type === "studio" || page.type === "compat") {
        let html = fs
          .readFileSync(source, "utf8")
          .replace(
            '<a class="wordmark">',
            '<a class="wordmark" href="../" title="Về Birthday For You">',
          );
        if (payments)
          html = html
            .replace(
              "</head>",
              '<link rel="icon" href="data:,"><link rel="stylesheet" href="/publish.css"><script src="/publish.js"></script></head>',
            )
            .replace('title="Xuất HTML"', 'title="Phát hành thiệp"')
            .replace(">Tải HTML</button>", ">Chọn gói gửi thiệp</button>")
            .replace("Chỉ áp dụng cho HTML.", "Áp dụng cho bản gửi đi.")
            .replace(
              "Người có tệp có thể đọc và sao chép nội dung, kể cả lời nhắn ẩn. Hãy kiểm tra người nhận trước khi gửi.",
              "Người có link hoặc QR có thể đọc và sao chép nội dung, kể cả lời nhắn ẩn.",
            )
            .replace(
              '<div class="rail">',
              '<div class="rail"><a class="sent-link" href="/my-templates/">Thiệp đã gửi ↗</a>',
            );
        out(dest, html);
      } else out(dest, fs.readFileSync(source));
    }
  }
  out("404.html", read("404.html").replace("SITE_HOME", origin || "/"));
  console.log("Birthday For You ·", pages.size, "đường dẫn ·", site);
}
if (require.main === module)
  build("dist", {
    storefront:
      process.argv.includes("--storefront") ||
      process.argv.includes("--payments"),
    payments: process.argv.includes("--payments"),
    url:
      process.argv.includes("--payments") &&
      process.env.SEPAY_ENV !== "production"
        ? ""
        : process.env.STOREFRONT_URL,
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
module.exports = { build };
