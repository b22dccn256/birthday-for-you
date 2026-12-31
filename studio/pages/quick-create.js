const $ = (s) => document.querySelector(s);
const steps = ["themes", "card", "album", "letter", "finish"];
const labels = ["Chọn mẫu", "Thông tin", "Album", "Lời chúc", "Xem trước"];
const wishes = [
  [
    "Ngắn gọn",
    "Chúc {recipient} tuổi mới thật vui, luôn khỏe và có nhiều thời gian cho những điều mình yêu thích.",
  ],
  [
    "Bạn bè",
    "Chúc mừng sinh nhật {recipient}! Mong năm nay tụi mình có thêm thật nhiều chuyến đi và những câu chuyện cười đến đau bụng.",
  ],
  [
    "Gia đình",
    "Mừng sinh nhật {recipient}! Chúc cả nhà mình luôn có những bữa cơm đông đủ và thật nhiều dịp ngồi bên nhau như hôm nay.",
  ],
  [
    "Người thương",
    "Chúc mừng sinh nhật {recipient}! Cảm ơn vì đã cùng đi qua cả những ngày rất đỗi bình thường. Mong mình còn được đón thật nhiều sinh nhật bên nhau.",
  ],
];

export function sampleCheck(card, sample) {
  const left = [];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (card.recipient === sample.recipient) left.push("tên người nhận");
  if (card.date === sample.date) left.push("ngày sinh");
  if (card.sender && card.sender === sample.sender) left.push("chữ ký");
  if (card.chapters.includes("album")) {
    const count = card.memories.filter((m) =>
      m.file.startsWith("shared/"),
    ).length;
    if (count) left.push(count + " ảnh mẫu");
  }
  if (card.letter.some((p) => sample.letter.includes(p))) left.push("lời chúc");
  if (
    card.chapters.includes("present") &&
    card.gifts.some((g) => sample.gifts.some((s) => same(s, g)))
  )
    left.push("phiếu quà");
  if (card.surprise && card.surprise === sample.surprise)
    left.push("lời nhắn ẩn");
  if (card.links?.some((link) => sample.links?.some((s) => same(s, link))))
    left.push("liên kết");
  return left.length
    ? "Nội dung còn giống mẫu gồm " +
        left.join(", ") +
        ". Hãy kiểm tra trước khi gửi."
    : "";
}

export function quickCreate({
  panel,
  el,
  button,
  getCard,
  theme,
  changed,
  redraw,
  open,
  validate,
  exportCard,
  save,
}) {
  const editor = $("#editor"),
    guide = $("#guide"),
    actions = $("#quick-actions"),
    next = $("#step-next");
  let index = -1,
    relation = 0;
  function set(step, options) {
    index = step;
    if (options) relation = options.relation;
    guide.hidden = actions.hidden = index < 0;
    editor.classList.toggle("guided", index >= 0);
    if (index < 0) return;
    guide.querySelector("strong").textContent =
      "Bước " + (index + 1) + "/5 · " + labels[index];
    guide.querySelector("progress").value = index + 1;
    $("#step-back").disabled = !index;
    next.textContent =
      index === 4
        ? window.BFYPublish
          ? "Chọn gói gửi thiệp"
          : "Kiểm tra & tải HTML"
        : "Tiếp tục";
  }
  function jump(i) {
    set(i);
    open(steps[i]);
  }
  $("#advanced").onclick = () => {
    const tab = index === 4 ? "card" : steps[index];
    set(-1);
    open(tab);
  };
  $("#step-back").onclick = () => jump(index - 1);
  next.onclick = () => {
    if (index === 4) return exportCard();
    if (validate()) jump(index + 1);
  };
  function chapter(id, label) {
    const card = getCard(),
      list = card.chapters;
    if (!theme().chapters.includes(id)) return false;
    const line = el("label", panel),
      box = el("input", line);
    box.type = "checkbox";
    box.checked = list.includes(id);
    box.id = "include-" + id;
    line.append(" " + label);
    box.onchange = () => {
      if (box.checked) {
        const order = theme().chapters;
        const at = list.findIndex(
          (step) => order.indexOf(step) > order.indexOf(id),
        );
        list.splice(at, 0, id);
      } else list.splice(list.indexOf(id), 1);
      redraw(id);
    };
    return box.checked;
  }
  function suggestions() {
    const card = getCard();
    const label = el("label", panel, "Lời chúc gợi ý"),
      choice = el("select", label);
    for (const [name] of wishes) choice.add(new Option(name));
    choice.selectedIndex = relation;
    const text = el("p", panel);
    choice.onchange = () => {
      relation = choice.selectedIndex;
      text.textContent = wishes[relation][1].replace(
        "{recipient}",
        () => card.recipient,
      );
    };
    choice.onchange();
    button(panel, "Dùng lời chúc này", () => {
      card.letter = [wishes[relation][1]];
      const input = panel.querySelector("textarea");
      input.value = card.letter[0];
      changed();
    }).id = "use-wish";
  }
  function summary() {
    const c = getCard(),
      count = c.chapters.includes("album") ? c.memories.length : 0;
    el("h1", panel, "Gửi " + c.recipient);
    el(
      "p",
      panel,
      theme().name + " · " + c.chapters.length + " chương · " + count + " ảnh",
    );
    const warning = sampleCheck(c, theme().sample);
    if (warning) el("p", panel, warning).className = "sample-note";
    el(
      "p",
      panel,
      "Xem từng chương trên thiệp. Bước kiểm tra cuối sẽ đọc lại ảnh và tính dung lượng sau khi nén.",
    );
    button(panel, "Mở rộng xem trước", () => $("#show-preview").click());
    button(panel, "Sao lưu JSON", save).id = "quick-save";
  }
  return {
    set,
    chapter,
    suggestions,
    summary,
    get active() {
      return index >= 0;
    },
  };
}
