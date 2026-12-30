import { card } from "../config.js";
const mic = document.querySelector("#mic"),
  status = document.querySelector("#mic-status");
let session;
const idle = "Thổi nến bằng micro";
if (
  card.microphone &&
  window.isSecureContext &&
  navigator.mediaDevices?.getUserMedia &&
  window.AudioContext
)
  mic.hidden = false;
function release(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}
export function stopListening(message = "") {
  const last = session;
  session = null;
  if (last) {
    clearTimeout(last.timeout);
    cancelAnimationFrame(last.frame);
    release(last.stream);
    last.context?.close().catch(() => {});
  }
  mic.setAttribute("aria-pressed", "false");
  mic.title = idle;
  mic.setAttribute("aria-label", idle);
  status.textContent = message;
}
mic.onclick = async () => {
  if (session) return stopListening();
  if (document.querySelector("#blow").disabled) return;
  const active = (session = {});
  mic.setAttribute("aria-pressed", "true");
  mic.title = "Dừng micro";
  mic.setAttribute("aria-label", mic.title);
  status.textContent = "Cho phép dùng micro để thổi nến. Chạm lần nữa để hủy.";
  active.timeout = setTimeout(
    () => stopListening("Đã tắt micro. Cậu vẫn có thể nhấn nút thổi nến."),
    20000,
  );
  try {
    const context = (active.context = new AudioContext());
    const ready = context.resume().catch(() => false);
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (session !== active) {
      release(stream);
      return;
    }
    active.stream = stream;
    stream.getTracks().forEach(
      (track) =>
        (track.onended = () => {
          if (session === active)
            stopListening("Micro đã ngắt. Nhấn nút để thổi nến nhé.");
        }),
    );
    if ((await ready) === false) throw Error("audio unavailable");
    if (session !== active) return;
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let start,
      noise = 0,
      above;
    status.textContent = "Chờ một chút để đo tiếng nền…";
    function measure(t) {
      if (session !== active) return;
      start ??= t;
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += sample * sample;
      const level = Math.sqrt(sum / samples.length);
      if (t - start < 650) noise = Math.max(noise, level);
      else {
        if (!active.calibrated) {
          active.calibrated = true;
          status.textContent = "Thổi nhẹ vào micro nhé! Chạm lại để dừng.";
        }
        if (level > Math.max(0.035, noise * 2.4)) {
          above ??= t;
          if (t - above >= 250) {
            stopListening();
            document.querySelector("#blow").click();
            return;
          }
        } else above = undefined;
      }
      active.frame = requestAnimationFrame(measure);
    }
    active.frame = requestAnimationFrame(measure);
  } catch {
    if (session === active)
      stopListening("Không dùng được micro. Cậu nhấn nút thổi nến nhé.");
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopListening();
});
window.addEventListener("pagehide", () => stopListening());
