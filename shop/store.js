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
