import { card } from "../config.js";
const $ = (s) => document.querySelector(s);
const dialog = $("#puzzle"),
  board = $("#puzzle-board"),
  peek = $("#peek"),
  hint = $("#hint-piece");
const tiles = Array.from({ length: 9 }, (_, pos) => {
  const tile = document.createElement("button"),
    image = new Image();
  image.alt = "";
  image.draggable = false;
  tile.append(image);
  tile.onclick = () => choose(pos);
  board.append(tile);
  return tile;
});
let order = [],
  selected = -1,
  moves = 0,
  looking = false,
  won = false;
function paint() {
  const correct = order.filter((piece, pos) => piece === pos).length;
  won = correct === tiles.length;
  board.classList.toggle("whole", won || looking);
  tiles.forEach((tile, pos) => {
    const piece = looking ? pos : order[pos],
      img = tile.firstChild;
    img.style.left = -(piece % 3) * 100 + "%";
    img.style.top = -Math.floor(piece / 3) * 100 + "%";
    tile.disabled = looking || won;
    tile.setAttribute("aria-pressed", String(pos === selected));
    tile.setAttribute("aria-label", "Ô " + (pos + 1) + ", mảnh " + (piece + 1));
  });
  peek.setAttribute("aria-pressed", String(looking));
  peek.textContent = looking ? "Tiếp tục ghép" : "Xem ảnh gốc";
  hint.disabled = looking;
  $("#puzzle-progress").textContent = looking
    ? "Ảnh gốc"
    : correct + "/9 mảnh đúng · " + moves + " lượt đổi";
  $("#puzzle-controls").hidden = won;
  $("#puzzle-prize").hidden = !won;
  $("#puzzle-guide").textContent = won
    ? "Ghép xong rồi, " + card.recipient + " ơi!"
    : "Chọn hai mảnh để đổi chỗ.";
  if (won) {
    $("#puzzle-clue").textContent = card.surprise
      ? "Một bí mật nữa… Chạm vào ngày sinh rồi chạm quả cầu 3 lần nhé."
      : $(".print span").textContent;
    $("#puzzle-next").focus({ preventScroll: true });
  }
}
function swap(a, b) {
  [order[a], order[b]] = [order[b], order[a]];
  moves++;
  selected = -1;
  paint();
}
function choose(pos) {
  if (looking || won) return;
  if (selected >= 0 && pos !== selected) return swap(selected, pos);
  selected = selected === pos ? -1 : pos;
  paint();
}
function start() {
  selected = -1;
  moves = 0;
  looking = false;
  // Shuffle six positions into a single cycle, leaving three anchors.
  const positions = tiles.map((_, i) => i);
  order = positions.slice();
  for (let i = 8; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  for (let i = 0; i < 6; i++) order[positions[i]] = positions[(i + 1) % 6];
  paint();
  tiles[0].focus({ preventScroll: true });
}
$("#play-puzzle").onclick = () => {
  const source = $(".card img");
  for (const tile of tiles) {
    tile.firstChild.src = source.src;
    tile.firstChild.style.objectPosition = $("#orb img").style.objectPosition;
  }
  board.setAttribute("aria-label", "Ghép ảnh 3 × 3 · " + source.alt);
  dialog.showModal();
  start();
};
$("#shuffle").onclick = start;
peek.onclick = () => {
  selected = -1;
  looking = !looking;
  paint();
};
hint.onclick = () => {
  const pos = order.findIndex((piece, i) => piece !== i);
  if (pos !== -1) swap(pos, order.indexOf(pos));
};
board.onkeydown = (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[
    e.key
  ];
  if (!step) return;
  e.preventDefault();
  tiles[(tiles.indexOf(e.target) + step + 9) % 9].focus();
};
$("#puzzle-close").onclick = $("#puzzle-next").onclick = () => dialog.close();
dialog.onclose = () => {
  if (dialog.open) return;
  for (const tile of tiles) tile.firstChild.removeAttribute("src");
};
const globe = $("#globe"),
  note = $("#hidden-note");
let taps = 0;
$("#orb").addEventListener("click", () => {
  if (!card.surprise || ++taps !== 3) return;
  note.textContent = card.surprise;
  note.hidden = false;
  globe.classList.add("discovered");
  note.scrollIntoView({ block: "nearest" });
});
globe.addEventListener("close", () => {
  taps = 0;
  note.hidden = true;
  note.textContent = "";
  globe.classList.remove("discovered");
});
