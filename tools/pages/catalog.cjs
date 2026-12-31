// Editorial facets apply to the free Studio gallery only. Never attach an
// order or a price to a theme. Paid services use shop/catalog.json.
const selection = [
  ["sakura", "Lãng mạn", "love friends", "Hoa anh đào bên cây cầu đỏ"],
  ["stars", "Vũ trụ", "love friends", "Một lời chúc giữa ngàn sao"],
  ["winter", "Mùa đông", "friends family", "Bông tuyết pha lê trên hồ băng"],
  ["amber", "Ấm áp", "love family", "Nắng vàng trên mặt hồ mùa đông"],
];
const recipients = [
  ["all", "Tất cả", ""],
  ["love", "Người yêu", "heart"],
  ["friends", "Bạn bè", "users"],
  ["family", "Gia đình", "house"],
];
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const icon = (name) => (name ? `<i data-lucide="${name}"></i>` : "");
const money = (price) => price.toLocaleString("vi-VN") + " ₫";
const firstPrice = money(
  Math.min(
    ...require("../../shop/catalog.json")
      .services.filter((s) => s.price > 0)
      .map((s) => s.price),
  ),
);
const favorite = (
  p,
) => `<button class="favorite icon" data-favorite="${p.key}" aria-pressed="false"
  aria-label="Yêu thích ${escape(p.theme.name)}">${icon("heart")}</button>`;
function productsFor(pages) {
  const products = [];
  for (const [route, page] of pages) {
    if (page.type !== "product") continue;
    const { theme } = page;
    const row = selection.find(([id]) => id === theme.id);
    const [, style, recipients, caption] = row || [
      theme.id,
      "Sinh nhật",
      "friends",
      theme.description,
    ];
    const key = theme.id + "@" + theme.version;
    products.push({
      ...page,
      route,
      key,
      style,
      recipients,
      caption,
      rank: row ? selection.indexOf(row) : selection.length,
    });
  }
  return products.sort((a, b) => a.rank - b.rank);
}

function gallery(products, root, full, publish = false) {
  if (publish) products = products.filter((p) => p.theme.id !== "amber");
  const filters = recipients
    .map(
      ([key, title, glyph]) =>
        `<button value="${key}" aria-pressed="${key === "all"}">${icon(glyph)}${title}</button>`,
    )
    .join("");
  const cards = products
    .map((p) => {
      const name = escape(p.theme.name);
      const tag = full ? "h2" : "h3";
      return `<article data-recipients="${publish && p.theme.id === "winter" ? "love friends family" : p.recipients}" data-style="${publish && p.theme.id === "winter" ? "Mùa đông Nắng ấm" : p.style}" data-id="${p.theme.id}">
      <a class="card-main" href="${root + p.route}">
        <div class="cover"><img src="${root + p.cover}" width="720" height="560" alt="" loading="lazy"></div>
        <${tag} class="card-name">${name}</${tag}>
        <span class="caption">${publish && p.theme.id === "winter" ? "Hai màu · Băng xanh và Nắng ấm" : p.style + " · Thiệp 3D"}</span>
        <span class="price">${publish ? "Tạo nháp miễn phí" : "Miễn phí"}</span>
      </a>
      ${favorite(p)}
      <div class="card-actions">
        <a class="demo" href="${root + p.demo}" data-demo="${p.key}" data-title="${name}" aria-label="Xem demo ${name}">${icon("circle-play")} Xem demo</a>
        <button class="copy icon" aria-label="Sao chép liên kết mẫu ${name}" title="Sao chép liên kết demo">${icon("copy")}</button>
        <a class="choose" href="${root + p.route}" aria-label="Chọn mẫu ${name}">Chọn mẫu ${icon("arrow-right")}</a>
      </div>
    </article>`;
    })
    .join("");
  const heading = full ? "h1" : "h2";
  return `<section id="templates" class="wrap section" aria-labelledby="library">
    <div class="row">
      <${heading} id="library">Bộ sưu tập thiệp</${heading}>
      <div class="filters" role="group" aria-label="Dành tặng ai?">${filters}</div>
      ${full ? "" : `<a class="more" href="${root}collections/">Xem tất cả ${icon("arrow-right")}</a>`}
    </div>
    <div class="search-tools" ${full ? "" : "hidden"}>
      <label class="filter">${icon("search")}<input type="search" id="query" aria-label="Tìm mẫu thiệp" placeholder="Tìm mẫu thiệp…"></label>
      <button id="saved" aria-pressed="false">${icon("heart")} Yêu thích</button>
      <span id="count" role="status"></span>
    </div>
    <div class="gallery">${cards}</div>
    <p id="empty" hidden role="status"><span>Không tìm thấy mẫu phù hợp.</span> <button>Xem mọi mẫu</button></p>
  </section>`;
}

function detail(p, root, publish = false) {
  const name = escape(p.theme.name);
  const { capabilities, chapters } = p.theme;
  const points = [
    [
      "images",
      chapters.includes("album") &&
        (capabilities.puzzle ? "Album ảnh và trò chơi ghép hình" : "Album ảnh"),
    ],
    [
      "cake",
      chapters.includes("party") && "Bánh sinh nhật 3D có thể xoay và thổi nến",
    ],
    [
      "mail-open",
      chapters.includes("letter") &&
        "Lá thư riêng" + (capabilities.voice ? " kèm lời nhắn thoại" : ""),
    ],
    ["gift", chapters.includes("present") && "Hộp quà và phiếu quà tặng"],
    ["flame", capabilities.lantern && "Viết điều ước và thả đèn trời"],
  ];
  return `<div class="wrap">
    <div class="crumbs"><a href="${root}">Trang chủ</a> / <a href="${root}collections/">Bộ sưu tập</a> / ${name}</div>
    <section class="detail">
      <div class="photo">
        <a href="${root + p.demo}" data-demo="${p.key}" data-title="${name}" aria-label="Mở bản demo ${name}"><img src="${root + p.screenshot}" alt="Màn mở đầu của thiệp ${name}" width="1080" height="675"></a>
        <div class="photo-caption"><span>${icon("monitor-smartphone")} Dùng trên điện thoại và máy tính</span>
          <button class="copy icon" aria-label="Sao chép liên kết demo" title="Sao chép liên kết demo" data-url="${root + p.demo}">${icon("copy")}</button>
        </div>
      </div>
      <div class="detail-text">
        <div class="kicker">${icon("sparkles")} Thiệp 3D · ${p.style}</div>
        <div class="row"><h1>${name}</h1>${favorite(p)}</div>
        <p class="price" data-template="${p.key}">${publish ? "Xem thử miễn phí · Gửi link từ " + firstPrice : "Miễn phí cho mục đích cá nhân"}</p>
        ${publish && ["amber", "winter"].includes(p.theme.id) ? `<div class="tones">Màu hồ băng <a aria-current="${p.theme.id === "winter"}" href="../ho-bang/">Băng xanh</a><a aria-current="${p.theme.id === "amber"}" href="../nang-am/">Nắng ấm</a></div>` : ""}
        <p>${escape(p.caption)}. Thay tên người nhận, ngày sinh, lời chúc và ảnh bằng kỷ niệm của bạn.</p>
        <ul>${points
          .filter(([, text]) => text)
          .map(([glyph, text]) => `<li>${icon(glyph)}${text}</li>`)
          .join("")}</ul>
        <div class="actions">
          <a class="primary" href="${root}studio/?template=${encodeURIComponent(p.key)}">${icon("pen-line")}Cá nhân hóa</a>
          <a class="play" href="${root + p.demo}" data-demo="${p.key}" data-title="${name}">${icon("circle-play")}Xem demo</a>
        </div>
        <p class="fine">${publish ? "Chỉnh sửa và xem trước trong Studio. Chọn gói khi phát hành, nhận liên kết và mã QR để gửi ngay." : "Tải tệp HTML ngay sau khi xem trước trong Studio. Bạn giữ tệp trên máy, không có thời hạn sử dụng hay liên kết riêng tự động."}</p>
      </div>
    </section>
  </div>`;
}

function plans(catalog, root, full, self = false) {
  const heading = full ? "h1" : "h2",
    tag = full ? "h2" : "h3";
  const list = (self ? catalog.services.slice(1) : catalog.packages)
    .map((plan) => {
      const features = self
        ? [
            plan.uses > 1
              ? "3 lượt Trọn vẹn trong 12 tháng"
              : "Chọn bất kỳ mẫu 3D nào",
            "Tối đa " +
              plan.photos +
              " ảnh" +
              (plan.voice ? " và lời nhắn thoại" : ""),
            plan.days === 365
              ? "Link và QR 1 năm mỗi thiệp"
              : "Link và QR 30 ngày",
            plan.download && "Hẹn giờ mở, tải HTML, không logo",
          ]
        : [
            "Tên, lời chúc và chữ ký",
            "Thổi nến và mở thư",
            plan.photos && "Album tối đa " + plan.photos + " ảnh",
            plan.voice && "Một lời nhắn thoại",
          ];
      const featured = self && plan.id === "FULL",
        label = self ? "Chọn mẫu 3D" : "Chọn gói";
      return `<div class="plan${featured ? " featured" : ""}">
 ${featured ? '<span class="recommend">Gợi ý cho bạn</span>' : ""}
 ${icon(self ? (plan.uses > 1 ? "gift" : plan.voice ? "mic" : "mail") : plan.voice ? "mic" : plan.photos ? "images" : "mail")}
 <${tag} class="plan-name">${escape(plan.name)}</${tag}><strong>${money(plan.price)}</strong>
 <ul>${features
   .filter(Boolean)
   .map((text) => `<li>${icon("check")}${text}</li>`)
   .join("")}</ul>
 <a class="${featured ? "primary" : "play"}" href="${root}${self ? "collections" : "custom-order"}/?plan=${plan.id}" aria-label="${label} · ${escape(plan.name)}">${label} ${icon("arrow-right")}</a>
 </div>`;
    })
    .join("");
  if (self)
    return `<section class="service section" id="self"><div class="wrap">
 <${heading}>Gửi thiệp 3D bằng link và QR</${heading}>
 <p>Chọn mẫu, viết lời chúc và xem thử miễn phí. Chỉ thanh toán khi phát hành. Người nhận mở thiệp trên điện thoại mà không cần cài ứng dụng.</p>
 <div class="plans">${list}</div>
 <div class="free-choice">
   <img src="${root}covers/candlelight.webp" width="76" height="76" loading="lazy" alt="">
   <div><b>Bánh và thư · Miễn phí</b><br>Thổi nến để mở thư. Link và QR 7 ngày, có logo Birthday For You.</div>
   <a class="play" href="${root}checkout/">Tạo thiệp miễn phí</a>
 </div>
 <a class="service-link" href="${root}my-templates/">Thiệp của tôi</a> · <a class="service-link" href="${root}shop/#packages">Nhờ làm hộ từ ${money(catalog.packages[0].price)}</a>
 </div></section>`;
  return `<section class="service section" id="packages">
    <div class="wrap">
      <${heading}>Thiệp theo yêu cầu</${heading}>
      <p>Chọn một gói để chúng mình làm thiệp bánh và thư cho bạn. Mỗi gói gồm một tệp HTML với ba màu để lựa chọn. Các mẫu 3D trong Studio dành riêng cho người tự tạo thiệp.</p>
      <div class="plans">${list}</div>
      <p>Hai bên thống nhất thời gian giao, cách thanh toán và điều kiện sửa hoặc hủy trước khi bạn chuyển tiền.</p>
    </div>
  </section>`;
}
module.exports = {
  productsFor,
  gallery,
  detail,
  plans,
  icon,
  escape,
  money,
  firstPrice,
};
