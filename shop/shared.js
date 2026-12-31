const $ = (id) => document.getElementById(id);
const money = (n) => n.toLocaleString("vi-VN") + " ₫";
const plan = () => catalog.packages.find((p) => p.id === $("plan").value);
const color = () => catalog.colors.find((c) => c.id === $("color").value);
const renderCard = (info) =>
  cardShell.replace("/*CARD*/", () =>
    JSON.stringify(info).replaceAll("<", "\\u003c"),
  );
function download(text, name, type) {
  const blob = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = blob;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(blob), 30000);
}
for (const p of catalog.packages)
  $("plan").add(new Option(p.name + " · " + money(p.price), p.id));
for (const c of catalog.colors) $("color").add(new Option(c.name, c.id));
function features(p) {
  return [
    "Thổi nến và mở thư",
    "Tên, lời chúc và chữ ký",
    ...(p.photos ? ["Album tối đa " + p.photos + " ảnh"] : []),
    ...(p.voice ? ["Một lời nhắn thoại"] : []),
  ];
}
function reference() {
  return "BFY-" + crypto.randomUUID().slice(0, 8).toUpperCase();
}
