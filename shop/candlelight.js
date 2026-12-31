const $ = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Keep the lights in the same positions while personalizing a preview.
let seed = 5;
function roll() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function ornament(parent, className, x, y, size) {
  const element = document.createElement("i");
  element.className = className;
  element.style.left = x + "%";
  element.style.top = y + "%";
  element.style.width = size;
  element.style.height = size;
  parent.append(element);
  return element;
}
for (let k = 0; k < 122; k++) {
  const x = roll() * 100,
    y = roll() * 100;
  if (x > 16 && x < 84 && y < 35) continue;
  const haze = k % 4 === 0;
  const bright = k % 5 === 0;
  const size = haze
    ? 1 + roll() * 9 + "vmin"
    : bright
      ? 1.4 + roll() * 2.7 + "vmin"
      : 1 + roll() * 2.2 + "px";
  const star = ornament(
    $("stars"),
    haze ? "halo" : bright ? "gleam pulse" : "",
    x,
    y,
    size,
  );
  star.style.opacity = haze ? 0.09 + roll() * 0.22 : 0.3 + roll() * 0.68;
  if (bright) star.style.animationDelay = -roll() * 7 + "s";
}
for (const side of [0, 1]) {
  const strand = document.createElement("div");
  strand.className = "strand";
  strand.innerHTML =
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="M-5 13 Q32 66 86 -8"/></svg>';
  $("lights").append(strand);
  for (let j = 1; j < 13; j++) {
    const t = j / 13;
    const x = -5 * (1 - t) ** 2 + 64 * t * (1 - t) + 86 * t * t;
    const y = 13 * (1 - t) ** 2 + 132 * t * (1 - t) - 8 * t * t;
    const bulb = ornament(strand, "", x, y, "");
    if (j % 2) bulb.style.opacity = 0.65;
  }
  for (const [x, h] of [
    [12, side ? 72 : 106],
    [31, side ? 57 : 42],
  ]) {
    const star = document.createElement("span");
    star.className = "hanging";
    star.style.left = x + "%";
    star.style.height = h + "%";
    strand.append(star);
  }
}

function fill(data) {
  document.documentElement.dataset.tone = data.color.id;
  $("name").textContent = $("dear").textContent = data.name;
  $("name").className =
    data.name.length > 24 ? "very-long" : data.name.length > 12 ? "long" : "";
  $("words").textContent = data.words;
  $("signature").textContent = data.signature;
}
fill(card);

function celebrate() {
  const colors = ["#ffe5a9", "#fff7e1", "#ff97af", "#efac40"];
  for (let k = 0; k < 38; k++) {
    const x = (roll() - 0.5) * 115;
    const spark = ornament(
      $("burst"),
      "spark",
      48 + roll() * 4,
      50,
      4 + roll() * 5 + "px",
    );
    spark.style.background = colors[k % colors.length];
    spark.style.animationDelay = roll() * 0.24 + "s";
    spark.style.setProperty("--x", x + "vw");
    spark.style.setProperty("--y", -(roll() * 48 + 6) + "vh");
    spark.style.setProperty("--end", x * 1.25 + "vw");
    if (k % 2) spark.style.borderRadius = "0 60%";
  }
  setTimeout(() => $("burst").replaceChildren(), 1900);
}
let timer;
function changeScene(letter, focus) {
  clearTimeout(timer);
  $("front").classList.remove("out");
  $("wish").disabled = false;
  $("front").hidden = letter;
  $("letter").hidden = !letter;
  if (focus)
    (letter ? document.querySelector("h2") : $("wish")).focus({
      preventScroll: true,
    });
  scrollTo(0, 0);
  if (preview) parent.postMessage({ type: "cake-scene", letter }, "*");
}
function wish() {
  if ($("wish").disabled) return;
  if (reduced.matches) return changeScene(true, true);
  $("front").classList.add("out");
  $("wish").disabled = true;
  timer = setTimeout(() => {
    celebrate();
    changeScene(true, true);
  }, 800);
}
$("wish").onclick = $("cake").onclick = wish;
$("again").onclick = () => {
  $("burst").replaceChildren();
  changeScene(false, true);
};
if (preview) {
  window.addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const message = event.data;
    if (message?.type === "cake-content") fill(message.data);
    if (message?.type === "cake-switch") changeScene(message.letter, false);
  });
  parent.postMessage({ type: "cake-ready" }, "*");
}
