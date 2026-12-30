import { drawStar } from "./particles/stars.js";
import { drawPetal } from "./particles/petals.js";
import { drawSnow } from "./particles/snow.js";
import { card } from "../config.js";
import { lightMode } from "../core/quality.js";
const { type, count, speed } = card.tokens.particles;
const paint = { snow: drawSnow, stars: drawStar, petals: drawPetal }[type];
let frame;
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
  flakes = Array.from({ length: Math.min(count, w * 0.23) }, (_, i) => ({
    x: rand() * w,
    y: rand() * h,
    r: [0.72, 1.45, 2.85][i % 3],
    p: rand() * 6,
  }));
}
if (s && paint) {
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
  if (!reduce) frame = requestAnimationFrame(draw);
  if (t - last < 33 && t) return;
  last = t;
  s.clearRect(0, 0, w, h);
  const opening = document.body.dataset.step === "intro";
  const limit =
    type === "petals"
      ? Math.min(lightMode() ? 18 : 56, flakes.length)
      : lightMode()
        ? Math.min(45, flakes.length)
        : opening
          ? Math.min(
              navigator.hardwareConcurrency <= 4 ? 95 : 200,
              flakes.length,
            )
          : flakes.length;
  for (let i = 0; i < limit; i++) {
    const f = flakes[i];
    paint(s, f, t * speed, h, speed, i);
  }
}
if (s && paint && count) {
  draw(0);
  if (!reduce)
    document.addEventListener("visibilitychange", () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) draw(performance.now());
    });
  addEventListener("pagehide", () => cancelAnimationFrame(frame));
  addEventListener("pageshow", (e) => {
    if (e.persisted && !reduce) {
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
  });
}
