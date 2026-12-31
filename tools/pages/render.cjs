const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const { face } = require("../../build.cjs");
const { files } = require("../../src/template-engine/registry.cjs");
const { base } = require("./routes.cjs");
const {
  productsFor,
  detail,
  gallery,
  plans,
  escape,
  icon,
  money,
} = require("./catalog.cjs");
const catalog = require("../../shop/catalog.json");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const fill = (html, values) =>
  html.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!Object.hasOwn(values, name)) throw Error("Thiếu nội dung " + name);
    return values[name];
  });
const externalService =
  "https://birthday-for-you-vn.kh-ng-gian-l-6841.chatgpt.site/";

async function assets(products, out) {
  const hero = fs.readFileSync(path.join(__dirname, "birthday-rose.webp"));
  out("covers/birthday.webp", hero);
  out(
    "covers/birthday-mobile.webp",
    await sharp(hero).resize({ width: 960 }).webp({ quality: 82 }).toBuffer(),
  );
  for (const p of products) {
    const prefix = "covers/" + p.theme.id + "-v" + p.theme.version;
    for (const [key, suffix] of [
      ["cover", "-cover.webp"],
      ["screenshot", "-demo.webp"],
    ]) {
      const name = prefix + suffix;
      const source = path.join(__dirname, name);
      if (fs.existsSync(source)) {
        out(name, fs.readFileSync(source));
        p[key] = name;
      } else if (key === "cover") {
        // A newly registered template may precede the first browser capture.
        const image = files.get(p.theme.backgrounds.dawn);
        out(
          name,
          await sharp(image)
            .resize({ width: 720 })
            .webp({ quality: 82 })
            .toBuffer(),
        );
        p[key] = name;
      } else p[key] = p.cover;
    }
  }
  const licenses = ["be-vietnam-pro", "cormorant-garamond"].map((family) =>
    fs.readFileSync(
      path.join(
        path.dirname(require.resolve("@fontsource/" + family + "/400.css")),
        "LICENSE",
      ),
      "utf8",
    ),
  );
  const css =
    "/*\n" +
    licenses.join("\n") +
    "\n*/\n" +
    face("@fontsource/be-vietnam-pro/400.css") +
    face("@fontsource/be-vietnam-pro/600.css") +
    face("@fontsource/cormorant-garamond/700.css") +
    face("@fontsource/cormorant-garamond/700-italic.css") +
    read("style.css");
  out("site.css", css);
  out(
    "site.js",
    require("esbuild").buildSync({
      entryPoints: [path.join(__dirname, "library.js")],
      bundle: true,
      write: false,
      minify: true,
      legalComments: "inline",
    }).outputFiles[0].text,
  );
}

function metadata(origin, route, product, isShop) {
  if (!origin) return '<meta name="robots" content="noindex">';
  const url = origin + route;
  const image =
    origin + (product ? product.screenshot : "covers/birthday.webp");
  let markup = `<link rel="canonical" href="${url}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${image}">`;
  const structured = (data) =>
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;
  if (product)
    markup += structured({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.theme.name,
      url,
      description: product.caption + ". Mẫu miễn phí cho mục đích cá nhân.",
      image,
      offers: { "@type": "Offer", url, price: 0, priceCurrency: "VND" },
    });
  if (isShop)
    markup += structured({
      "@context": "https://schema.org",
      "@type": "Service",
      name: "Thiệp sinh nhật theo yêu cầu",
      url,
      offers: catalog.packages.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: plan.price,
        priceCurrency: "VND",
        url: origin + "custom-order/?plan=" + encodeURIComponent(plan.id),
      })),
    });
  return markup;
}

function faq(storefront, payments) {
  return `<section class="faq wrap section">
    <h2>Câu hỏi thường gặp</h2>
    <div>
      ${
        payments
          ? `<details><summary>Sau khi thanh toán SePay, mình mở mẫu ở đâu?</summary>
        <p>Với gói tự làm bánh và thư, khi giao dịch được xác nhận bạn sẽ được chuyển đến Mẫu của tôi. Lưu mã khôi phục để dùng trên máy khác. Khi nâng gói, hãy dùng đúng trình duyệt đã mua hoặc khôi phục trước.</p></details>`
          : ""
      }
      <details><summary>Tự tạo thiệp 3D có mất phí không?</summary>
        <p>Bạn được dùng các mẫu 3D miễn phí cho mục đích cá nhân. Có thể tải thiệp ngay khi hoàn tất trong Studio.</p></details>
      ${
        storefront
          ? `<details><summary>Đặt làm thiệp và thanh toán thế nào?</summary>
        <p>Với dịch vụ làm hộ, hãy gửi nội dung đơn qua Zalo, Messenger hoặc email. Mã BFY trên bản soạn giúp đối chiếu khi liên hệ. Hãy chờ xác nhận lịch giao, phí và điều kiện sửa hoặc hủy. Dịch vụ làm hộ chưa thu tiền trên website.</p></details>`
          : ""
      }
      <details><summary>Người nhận mở thiệp bằng cách nào?</summary>
        <p>Tải tệp HTML về máy và mở bằng trình duyệt. Nếu ứng dụng nhắn tin chặn tệp, hãy dùng dịch vụ chia sẻ tệp bạn tin tưởng.</p></details>
      <details><summary>Thiệp được lưu trong bao lâu?</summary>
        <p>Bạn giữ tệp HTML để xem lại ngoại tuyến. Bản nháp Studio nằm trong trình duyệt và có thể mất khi xóa dữ liệu. Hãy lưu thêm tệp JSON để chỉnh sửa sau này.</p></details>
      <details><summary>Ai có thể xem ảnh và lời chúc?</summary>
        <p>Ai có tệp HTML đều xem được nội dung. Thiệp đã đăng công khai có thể được mở bởi người biết hoặc đoán được mã. Chỉ chia sẻ với người bạn tin tưởng.</p></details>
    </div>
  </section>`;
}

async function renderSite({
  pages,
  origin,
  storefront,
  storeUrl,
  out,
  payments,
}) {
  const products = productsFor(pages);
  await assets(products, out);
  const layout = read("index.html") + read("footer.html");
  const shell = payments
    ? layout
        .replace('content="no-referrer"', 'content="same-origin"')
        .replace(
          '<link rel="stylesheet" href="{{root}}site.css">',
          '$&\n    <link rel="stylesheet" href="{{root}}purchase.css">',
        )
    : layout;
  const order =
    storefront && require("../../shop/build.cjs").storefrontScript(catalog);
  const minimum = money(Math.min(...catalog.packages.map((p) => p.price)));
  const selfMinimum =
    payments && money(Math.min(...catalog.packages.map((p) => p.selfPrice)));
  const sitemap = [];
  if (payments) {
    const { cardForPlan } = require("../../shop/build.cjs");
    out("purchase.js", read("purchase.js"));
    out("purchase.css", read("purchase.css"));
    out("preview.json", JSON.stringify({ shell: cardForPlan() }));
    out("colors.json", JSON.stringify(catalog.colors));
  }
  for (const [route, { type, source, to }] of pages) {
    if (source || to) continue;
    const root = "../".repeat(route.split("/").length - 1);
    const home = root || "#top";
    const service = storefront ? root + "shop/" : storeUrl || externalService;
    const product = products.find((p) => p.route === route);
    const nav = [
      [home, "Trang chủ", "home"],
      storefront && [service, "Cửa hàng", "shop"],
      [root + "#templates", "Bộ sưu tập", "collections"],
      payments
        ? [root + "my-templates/", "Mẫu của tôi", "owned"]
        : [root + "#guide", "Cách tạo thiệp"],
      [root + "#cards", "Tìm thiệp"],
    ];
    const links =
      nav
        .filter(Boolean)
        .map(
          ([href, label, tab]) =>
            `<a href="${href}"${tab === type ? ' aria-current="page"' : ""}>${label}</a>`,
        )
        .join("") +
      (storefront
        ? `<a class="mobile-action" href="${root}custom-order/">Đặt thiệp theo yêu cầu</a>`
        : `<a class="mobile-action" href="${root}studio/">Tạo thiệp trong Studio</a>`);
    const mainAction = payments
      ? `<a class="primary studio" href="${root}shop/">${icon("gift")}Chọn gói</a>`
      : storefront
        ? `<a class="primary studio" href="${root}custom-order/">${icon("gift")}Đặt thiệp</a>`
        : `<a class="primary studio" href="${root}studio/">${icon("pen-line")}Tạo thiệp</a>`;
    const announcement = storefront
      ? `<a href="${service}">Tự tạo thiệp miễn phí · Đặt làm từ ${minimum}</a>`
      : `<a href="${root}studio/">Tự tạo thiệp miễn phí với Birthday Studio</a>`;
    let title,
      description,
      content,
      scripts = "";
    const guide = fill(read("guide.html"), { root });
    const questionList = faq(storefront, payments);
    const personal = ["checkout", "payment", "owned"].includes(type);
    const lookup = storefront
      ? `<section class="wrap" id="cards">
      <div class="intro">${icon("mail-open")}<div><h2>Bạn đã nhận mã thiệp?</h2>
      <p>Tra cứu thiệp công khai tại thư viện Birthday For You. Với mã đơn BFY, hãy liên hệ nơi bạn đã gửi đơn.</p></div></div>
      <a class="primary" href="${base}#cards">Tìm thiệp ${icon("arrow-up-right")}</a>
    </section>`
      : read("lookup.html");
    switch (type) {
      case "home": {
        title = "Thiệp sinh nhật 3D cá nhân hóa";
        description =
          "Tạo thiệp sinh nhật online với ảnh, lời chúc, bánh 3D và những món quà bất ngờ. Xem thử miễn phí trong Birthday Studio.";
        const hero = products.find((p) => p.theme.id === "sakura");
        content =
          fill(read("hero.html"), {
            demoKey: hero.key,
            demoTitle: escape(hero.theme.name),
          }) +
          gallery(products, root, false) +
          (storefront ? plans(catalog, root, false, payments) : "") +
          guide +
          questionList +
          lookup;
        break;
      }
      case "collections":
        title = "Bộ sưu tập thiệp sinh nhật";
        description =
          "Chọn mẫu thiệp 3D miễn phí cho người yêu, bạn bè và gia đình. Xem demo và lưu các mẫu yêu thích.";
        content = gallery(products, root, true) + guide;
        break;
      case "product":
        title = product.theme.name + " · Thiệp sinh nhật 3D";
        description =
          product.caption +
          ". Xem bản demo và cá nhân hóa thiệp miễn phí với Birthday Studio.";
        content = detail(product, root) + questionList;
        break;
      case "shop":
        title = payments
          ? "Cửa hàng thiệp sinh nhật bánh và thư"
          : "Cửa hàng thiệp sinh nhật theo yêu cầu";
        description =
          (payments
            ? "Tự làm thiệp bánh và thư từ " + selfMinimum + " hoặc đặt làm từ "
            : "Đặt làm thiệp bánh và thư từ ") +
          minimum +
          " hoặc tự tạo thiệp 3D trong Birthday Studio.";
        content =
          (payments ? plans(catalog, root, true, true) : "") +
          plans(catalog, root, !payments) +
          gallery(products, root, false) +
          questionList;
        break;
      case "checkout":
      case "owned":
      case "payment":
        title = {
          checkout: "Mua mẫu bánh và thư",
          owned: "Mẫu của tôi",
          payment: "Xác nhận thanh toán",
        }[type];
        description = title + " tại Birthday For You.";
        content = fill(read("purchase.html"), { type, title });
        break;
      case "order":
        title = "Đặt thiệp bánh và thư";
        description =
          "Thử màu thiệp, tự viết lời chúc và soạn đơn làm thiệp theo yêu cầu.";
        content =
          fill(read("order.html"), { review: order.dialog }) + questionList;
        scripts = '<script src="../order.js" defer></script>';
        out("order.js", order.script + "\n" + read("custom.js"));
        break;
      default:
        throw Error("Chưa có giao diện " + type);
    }
    if (payments && (personal || type === "home" || type === "shop"))
      scripts = `<script src="${root}purchase.js" defer></script>`;
    const { zalo, messenger, email } = catalog.contact;
    const privacy = storefront
      ? (payments
          ? "<p><strong>SePay.</strong> Máy chủ lưu mã đơn, quyền mua, giá, mã giao dịch và thông tin phiên. Cookie xác định trình duyệt được cấp quyền. Nội dung mẫu tự làm, ảnh và giọng nói được xử lý trên máy của bạn. Bảo vệ mã khôi phục như mật khẩu.</p>"
          : "") +
        "<p><strong>Đặt thiệp.</strong> Nội dung đơn gồm cả lời chúc bạn đã nhập. Bạn tự chọn nơi lưu hoặc gửi bản soạn. Không chia sẻ dữ liệu nhạy cảm.</p>"
      : "";
    out(
      route + "index.html",
      fill(shell, {
        title: escape(title + " · Birthday For You"),
        description: escape(description),
        metadata: metadata(
          personal ? "" : origin,
          route,
          product,
          type === "shop",
        ),
        root,
        home,
        links,
        mainAction,
        announcement: payments
          ? `<a href="${service}">Tự làm thiệp từ ${selfMinimum} · Thanh toán qua SePay</a>`
          : announcement,
        content,
        service,
        scripts,
        privacy,
        zalo: escape(zalo),
        messenger: escape(messenger),
        email: escape(email),
        phone: escape(zalo.split("/").filter(Boolean).pop()),
      }),
    );
    if (origin && !personal)
      sitemap.push("<url><loc>" + origin + route + "</loc></url>");
  }
  if (origin)
    out(
      "sitemap.xml",
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemap.join("\n")}</urlset>`,
    );
}
module.exports = { renderSite };
