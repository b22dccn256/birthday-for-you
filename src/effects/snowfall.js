import { card } from "../config.js";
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
  const limit = opening
    ? Math.min(navigator.hardwareConcurrency <= 4 ? 95 : 200, flakes.length)
    : flakes.length;
  for (let i = 0; i < limit; i++) {
    const f = flakes[i];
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
