import { makePresent } from "./parcel.js";
import { lightMode } from "../core/quality.js";
import { animate } from "motion";
import { gifts } from "../config.js";
const box = document.querySelector("#box"),
  cube = document.querySelector("#cube"),
  ticket = document.querySelector("#ticket");

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let lastDraw = -Infinity,
  model,
  frame,
  opening = 0,
  yaw = -0.49,
  target = -0.49,
  timer;
function tick(t) {
  if (box.hidden || box.closest("section").hidden || document.hidden) return;
  if (!reduce && t - lastDraw < (lightMode() || innerWidth < 650 ? 31 : 16)) {
    frame = requestAnimationFrame(tick);
    return;
  }
  lastDraw = t;
  yaw += (target - yaw) * 0.1;
  const u = opening ? Math.min(1, (t - opening) / 950) : 0;
  model.draw(yaw + (reduce ? 0 : Math.sin(t / 1400) * 0.075), Math.max(0, u));
  if (!reduce && u < 1) frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  if (box.hidden || box.closest("section").hidden || document.hidden) return;
  try {
    if (!model) model = makePresent(cube);
    if (model) {
      tick(performance.now());
      box.classList.add("real");
    }
  } catch {
    box.classList.remove("real");
  }
}
new MutationObserver(sync).observe(box.closest("section"), {
  attributes: true,
  attributeFilter: ["hidden"],
});
document.addEventListener("visibilitychange", sync);
document.addEventListener("qualitychange", () => {
  model?.quality();
  sync();
});
addEventListener("pagehide", () => {
  cancelAnimationFrame(frame);
  model?.dispose();
  model = null;
});
addEventListener("pageshow", (e) => {
  if (e.persisted) sync();
});
cube.onwebglcontextlost = () => {
  cancelAnimationFrame(frame);
  box.classList.remove("real");
  model?.dispose();
  model = null;
};
cube.onwebglcontextrestored = sync;
box.onpointermove = (e) => {
  const b = box.getBoundingClientRect();
  target = -0.49 + (e.clientX - b.x - b.width / 2) / b.width;
};
box.onpointerleave = () => (target = -0.49);
let n = -1;
function pick() {
  n =
    n < 0
      ? Math.floor(Math.random() * gifts.length)
      : (n + 1 + Math.floor(Math.random() * (gifts.length - 1))) % gifts.length;
  ticket.querySelector("h2").textContent = gifts[n][0];
  ticket.querySelector("p").textContent = gifts[n][1];
  ticket.hidden = false;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    animate(ticket, { opacity: [0, 1], y: [25, 0] }, { duration: 0.48 });
}
box.onclick = () => {
  if (box.disabled) return;
  box.disabled = true;
  opening = performance.now();
  box.classList.add("opened");
  document.querySelector("#unwrap").hidden = true;
  document.dispatchEvent(new Event("spark"));
  timer = setTimeout(
    () => {
      box.hidden = true;
      pick();
    },
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1050,
  );
};
document.querySelector("#again").onclick = pick;
export function resetGift() {
  clearTimeout(timer);
  opening = 0;
  box.hidden = box.disabled = false;
  ticket.hidden = true;
  box.classList.remove("opened");
  document.querySelector("#unwrap").hidden = false;
}
