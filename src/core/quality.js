// Session only. Never change the saved card or the current scene.
const control = document.querySelector("#quality");
let automaticLight =
  navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
let manualLight = false;
export const lightMode = () => manualLight || automaticLight;
function update() {
  const light = lightMode();
  document.body.dataset.quality = light ? "light" : "normal";
  control.textContent = manualLight ? "Nhẹ" : "Tự động";
  control.setAttribute("aria-label", "Chất lượng · " + control.textContent);
  control.setAttribute("aria-pressed", String(manualLight));
  control.title = manualLight
    ? "Trở về đồ họa tự động"
    : light
      ? "Tự động giảm tải đồ họa"
      : "Bật chế độ nhẹ";
  document.dispatchEvent(new Event("qualitychange"));
}
export function reportSlowFrames() {
  if (automaticLight) return;
  automaticLight = true;
  update();
}
control.onclick = () => {
  manualLight = !manualLight;
  update();
};
update();
