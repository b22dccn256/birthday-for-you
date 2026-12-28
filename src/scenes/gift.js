import { animate } from "motion";
import { gifts } from "../config.js";
const box = document.querySelector("#box"),
  cube = document.querySelector("#cube"),
  ticket = document.querySelector("#ticket");
for (const lid of [false, true]) {
  const part = document.createElement("span");
  part.className = lid ? "lid" : "base";
  for (const name of ["front", "rear", "left", "right", "top", "bottom"]) {
    const face = document.createElement("i");
    face.className = name;
    part.append(face);
  }
  if (lid) part.insertAdjacentHTML("beforeend", "<b></b><b></b>");
  cube.append(part);
}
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
  box.classList.add("opened");
  document.querySelector("#unwrap").hidden = true;
  document.dispatchEvent(new Event("spark"));
  setTimeout(
    () => {
      box.hidden = true;
      pick();
    },
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800,
  );
};
document.querySelector("#again").onclick = pick;
export function resetGift() {
  box.hidden = box.disabled = false;
  ticket.hidden = true;
  box.classList.remove("opened");
  document.querySelector("#unwrap").hidden = false;
}
