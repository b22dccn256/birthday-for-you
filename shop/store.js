const dialog = document.querySelector("dialog");
const example = {
  name: "An",
  signature: "Thương, Hạ",
  words:
    "Mong tuổi mới của cậu có nhiều buổi sáng được ngủ nướng, nhiều chuyến đi bất chợt và lúc nào cũng có người để dành miếng bánh cuối cùng cho cậu.\n\nSinh nhật vui nhé!",
  photos: [],
  voice: "",
};
const now = new Date();
$("deadline").min = new Date(now - now.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);
$("trial").hidden = catalog.live;
if (catalog.live) {
  $("contacts").hidden = false;
  for (const [key, label] of [
    ["zalo", "Zalo"],
    ["messenger", "Messenger"],
    ["email", catalog.contact.email],
  ]) {
    const a = document.createElement("a");
    a.href = key === "email" ? "mailto:" + label : catalog.contact[key];
    a.textContent = label;
    a.rel = "noreferrer noopener";
    a.target = "_blank";
    $("contacts").append(a);
  }
}
$("choose").textContent =
  "Chọn gói từ " + money(Math.min(...catalog.packages.map((p) => p.price)));
function sync() {
  $("summary").textContent =
    plan().name + " · " + color().name + " · " + money(plan().price);
  for (const button of document.querySelectorAll(".plans button")) {
    const selected = button.value === plan().id;
    button.closest("article").classList.toggle("selected", selected);
    button.textContent = selected ? "Đặt gói này" : "Chọn gói";
    button.setAttribute(
      "aria-label",
      button.textContent +
        " " +
        catalog.packages.find((p) => p.id === button.value).name,
    );
  }
}
function preview() {
  for (const b of $("swatches").children)
    b.setAttribute("aria-pressed", String(b.value === color().id));
  $("sample").srcdoc = renderCard({ ...example, color: color() });
  sync();
}
for (const c of catalog.colors) {
  const b = document.createElement("button");
  b.value = c.id;
  b.textContent = c.name;
  b.style.setProperty("--tone", c.accent);
  b.onclick = () => {
    $("color").value = c.id;
    preview();
  };
  $("swatches").append(b);
}
for (const p of catalog.packages) {
  const article = document.createElement("article");
  const title = document.createElement("h3");
  title.textContent = p.name;
  const price = document.createElement("strong");
  price.textContent = money(p.price);
  const ul = document.createElement("ul");
  for (const label of features(p)) {
    const li = document.createElement("li");
    li.textContent = label;
    ul.append(li);
  }
  const b = document.createElement("button");
  b.className = "secondary";
  b.value = p.id;
  b.onclick = () => {
    $("plan").value = p.id;
    sync();
    $("order").scrollIntoView();
    $("deadline").focus({ preventScroll: true });
  };
  article.append(title, price, ul, b);
  document.querySelector(".plans").append(article);
}
$("color").onchange = preview;
$("plan").onchange = sync;
preview();

let id;
$("request").onsubmit = (event) => {
  event.preventDefault();
  id ??= reference();
  const p = plan();
  const text = [
    "Birthday For You · " + id,
    "Gói: " + p.id + " · " + p.name,
    "Giá: " + money(p.price),
    "Màu: " + color().name,
    "Ngày muốn nhận: " + $("deadline").value.split("-").reverse().join("/"),
    "Nội dung: " + features(p).join(", "),
    "Ghi chú: " + ($("note").value.trim() || "Không"),
  ].join("\n");
  $("brief").value = text;
  $("status").textContent = "";
  $("how").textContent = catalog.live
    ? "Đơn chưa gửi. Dán đơn vào Zalo hoặc Messenger, hoặc mở email có sẵn nội dung rồi bấm gửi."
    : "Đơn thử chưa gửi. Ba kênh liên hệ sẽ mở khi cửa hàng nhận đơn.";
  for (const key of ["zalo", "messenger", "email"]) {
    const a = $(key);
    if (catalog.live) {
      a.href =
        key === "email"
          ? "mailto:" +
            catalog.contact.email +
            "?subject=" +
            encodeURIComponent("Đặt thiệp " + id) +
            "&body=" +
            encodeURIComponent(text)
          : catalog.contact[key];
      a.rel = "noreferrer noopener";
      a.target = "_blank";
    } else a.setAttribute("aria-disabled", "true");
  }
  dialog.showModal();
};
$("save").onclick = () =>
  download($("brief").value, id + ".txt", "text/plain;charset=utf-8");
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("brief").value);
    $("status").textContent = "Đã sao chép. Hãy gửi đơn qua kênh bạn chọn.";
  } catch {
    $("brief").select();
    $("status").textContent =
      "Đã chọn nội dung. Hãy dùng lệnh Sao chép của thiết bị.";
  }
};
