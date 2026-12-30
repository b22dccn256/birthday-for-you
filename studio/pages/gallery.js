export const styles = {
  snow: "Mùa đông",
  gold: "Ấm áp",
  spring: "Mùa xuân",
  stars: "Bầu trời sao",
  night: "Đêm sao",
};
const features = {
  voice: "Lời nhắn thoại",
  microphone: "Thổi nến bằng micro",
  puzzle: "Ghép ảnh",
  lantern: "Đèn trời",
  postcard: "Bưu thiếp",
  offline: "Ngoại tuyến",
};
export function featureNames(t) {
  return Object.keys(features)
    .filter((k) => t.capabilities[k])
    .map((k) => features[k]);
}
function tone(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((n) => parseInt(n, 16));
  const max = Math.max(r, g, b),
    diff = max - Math.min(r, g, b);
  if (diff < 16) return "Trung tính";
  const sector =
    max === r
      ? (g - b) / diff
      : max === g
        ? 2 + (b - r) / diff
        : 4 + (r - g) / diff;
  const hue = (sector * 60 + 360) % 360;
  return hue < 15 || hue >= 320
    ? "Hồng đỏ"
    : hue < 70
      ? "Vàng cam"
      : hue < 165
        ? "Xanh lá"
        : hue < 250
          ? "Xanh dương"
          : "Tím";
}
export function galleryFilters(root, catalog, draw) {
  const mapped = catalog.map((t) => ({
    tags: t.tags.map((s) => styles[s] || s),
    colors: t.palette.map(tone),
    features: featureNames(t),
    categories: t.category.map((s) => (s === "birthday" ? "Sinh nhật" : s)),
  }));
  const metadata = new Map(catalog.map((t, i) => [t, mapped[i]]));
  const choices = {};
  for (const [name, label] of Object.entries({
    categories: "Danh mục",
    tags: "Phong cách",
    colors: "Màu sắc",
    features: "Tính năng",
    order: "Sắp xếp",
  })) {
    const options =
      name === "order"
        ? ["Tên A–Z", "Tên Z–A"]
        : [...new Set(mapped.flatMap((m) => m[name]))];
    if (!options.length || (name === "categories" && options.length === 1))
      continue;
    const select = document.createElement("select");
    select.setAttribute("aria-label", label);
    select.dataset.filter = name;
    select.add(new Option(name === "order" ? "Đề xuất" : label, ""));
    for (const option of options) select.add(new Option(option));
    select.onchange = draw;
    root.append(select);
    choices[name] = select;
  }
  const reset = document.createElement("button");
  reset.textContent = "Đặt lại";
  reset.onclick = () => {
    for (const select of Object.values(choices)) select.value = "";
    draw();
  };
  const count = document.createElement("span");
  count.setAttribute("role", "status");
  root.append(reset, count);
  return (items, show) => {
    root.hidden = !show;
    if (!show) return items;
    const filtered = items.filter((t) =>
      Object.entries(choices).every(
        ([k, s]) =>
          !s.value || k === "order" || metadata.get(t)[k].includes(s.value),
      ),
    );
    const sort = choices.order.selectedIndex;
    if (sort)
      filtered.sort(
        (a, b) => (sort === 1 ? 1 : -1) * a.name.localeCompare(b.name, "vi"),
      );
    reset.disabled = !Object.values(choices).some((s) => s.value);
    count.textContent = filtered.length + " mẫu";
    return filtered;
  };
}
