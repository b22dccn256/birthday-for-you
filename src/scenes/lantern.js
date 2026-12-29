const dialog = document.querySelector("#lantern");
const form = document.querySelector("#wish-form");
const field = document.querySelector("#wish-text");
const result = document.querySelector("#wish-result");
const release = document.querySelector("#release");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function update() {
  document.querySelector("#wish-count").textContent =
    field.value.length + "/" + field.maxLength;
  release.disabled =
    !field.value.trim() || field.value.length > field.maxLength;
}
function clear() {
  field.value = "";
  update();
}
export function closeLantern() {
  if (!dialog.open) return;
  clear();
  dialog.classList.remove("released", "landed");
  dialog.close();
  form.hidden = false;
  result.hidden = true;
}
document.querySelector("#make-wish").onclick = () => {
  clear();
  dialog.showModal();
  field.focus();
};
field.oninput = update;
document.querySelector("#wish-cancel").onclick = closeLantern;
document.querySelector("#wish-done").onclick = closeLantern;
dialog.oncancel = (e) => {
  e.preventDefault();
  closeLantern();
};
window.addEventListener("pagehide", closeLantern);
form.onsubmit = (e) => {
  e.preventDefault();
  update();
  if (release.disabled || form.hidden) return;
  clear();
  form.hidden = true;
  result.hidden = false;
  dialog.classList.add("released");
  result.querySelector("p").textContent =
    "Mong điều cậu vừa ước sẽ thành hiện thực.";
  document.querySelector("#wish-done").focus({ preventScroll: true });
  if (motion.matches) dialog.classList.add("landed");
};
dialog.querySelector(".paper").onanimationend = (e) => {
  if (e.animationName === "floatAway" && dialog.open)
    dialog.classList.add("landed");
};
