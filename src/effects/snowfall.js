import { card } from "../config.js";
import { lightMode } from "../core/quality.js";
const snow = document.querySelector("#snowfall"),
  s = snow.getContext("2d");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seed = 9,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let w,
  h,
  flakes = [];
function resize() {
  w = snow.width = innerWidth;
  h = snow.height = innerHeight;
  flakes = Array.from({ length: Math.min(card.flakes, w * 0.23) }, (_, i) => ({
    x: rand() * w,
    y: rand() * h,
    r: [0.72, 1.45, 2.85][i % 3],
    p: rand() * 6,
  }));
}
if (s) {
  resize();
  document.addEventListener("qualitychange", () => {
    if (reduce) draw(0);
  });
  addEventListener("resize", () => {
    resize();
    if (reduce) draw(0);
  });
}
let last = 0;
function draw(t) {
  if (!reduce) requestAnimationFrame(draw);
  if (t - last < 33 && t) return;
  last = t;
  s.clearRect(0, 0, w, h);
  const opening = document.body.dataset.step === "intro";
  const limit = card.petals
    ? Math.min(lightMode() ? 18 : 56, flakes.length)
    : lightMode()
      ? Math.min(45, flakes.length)
      : opening
        ? Math.min(navigator.hardwareConcurrency <= 4 ? 95 : 200, flakes.length)
        : flakes.length;
  for (let i = 0; i < limit; i++) {
    const f = flakes[i];
    if (card.petals) {
      const phase = f.p + t * 0.001;
      const size = 0.6 + f.r * 0.24;
      s.save();
      s.translate(f.x + 33 * Math.sin(phase * 0.8), f.y);
      s.rotate(phase);
      s.scale(size, size * (0.35 + 0.65 * Math.abs(Math.sin(phase))));
      s.fillStyle = ["#ffbad2df", "#e75d8580", "#ffecedce"][i % 3];
      s.beginPath();
      s.moveTo(-6, 0);
      s.bezierCurveTo(-2, -4, 6, -5, 6, -1);
      s.lineTo(4, 0);
      s.bezierCurveTo(9, 3, 1, 5, -6, 0);
      s.fill();
      s.restore();
      f.y = (f.y + size * 1.05) % h;
      continue;
    }
    const r = f.r * (document.body.classList.contains("night") ? 0.59 : 1);
    s.fillStyle = "rgba(255,255,255," + (0.43 + f.p * 0.08) + ")";
    s.beginPath();

    const cx = f.x + 12 * Math.sin(t * 0.0006 + f.p);
    if (opening || !document.body.classList.contains("night")) {
      const rad = r * (0.52 + f.p * 0.115);
      if (r > 2 && f.p > 3) {
        const glow = s.createRadialGradient(cx, f.y, 0, cx, f.y, rad * 2);
        glow.addColorStop(0, "#ffffffdf");
        glow.addColorStop(0.4, "#ffffff8f");
        glow.addColorStop(1, "#ffffff00");
        s.fillStyle = glow;
      }
      s.arc(cx, f.y, rad * (r > 2 && f.p > 3 ? 2 : 1), 0, Math.PI * 2);
    } else s.arc(cx, f.y, r, 0, Math.PI * 2);
    s.fill();
    f.y = (f.y + r * 0.38) % h;
  }
}
if (s) draw(0);
