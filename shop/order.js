const dialog = $("review-order");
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
    $("recipient")?.value.trim() &&
      "Người nhận: " + $("recipient").value.trim(),
    $("words")?.value.trim() && "Lời chúc: " + $("words").value.trim(),
    $("signature")?.value.trim() && "Ký tên: " + $("signature").value.trim(),
  ]
    .filter(Boolean)
    .join("\n");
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
