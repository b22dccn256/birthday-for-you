const land = document.querySelector("#land"),
  c = land.getContext("2d"),
  snow = document.querySelector("#snowfall"),
  s = snow.getContext("2d");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seed = 9,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const line = (x, y, u, v, color, w) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
};
function pine(x, y, h, col) {
  c.save();
  c.translate(x, y);
  c.scale(h / 100, h / 100);
  line(0, 0, 0, -99, col, 1.5);
  for (let i = 1; i < 43; i++) {
    const a = i * 2.14,
      b = -100 + i * 2.18,
      r = (2 + i * 0.46) * (0.55 + rand() * 0.55);
    for (const side of [-1, 1]) {
      const w = r * side * (0.65 + rand() * 0.42);
      line(0, b, w, b + r * 0.48, col, 1.4);
      for (let j = 0; j < 10; j++) {
        const t = j / 10,
          u = w * t,
          v = b + t * r * 0.45;
        line(
          u,
          v,
          u + side * r * 0.3,
          v + r * (rand() * 0.36 - 0.13),
          col,
          1.3,
        );
        if (j % 2 === 0)
          line(
            u,
            v - 1,
            u + side * r * 0.28,
            v - 1 - r * rand() * 0.12,
            "#effaffcc",
            1.2,
          );
      }
    }
  }
  c.restore();
}
function paint() {
  seed = 9;
  const w = (land.width = 1680),
    h = (land.height = 1000);
  for (let layer = 0; layer < 4; layer++) {
    const g = c.createLinearGradient(0, 330, 0, 780);
    g.addColorStop(0, ["#e7f4ff", "#b1cde5", "#7da0c5", "#547eab"][layer]);
    g.addColorStop(1, "#f8fcff");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, h);
    let v = 0;
    for (let x = 0; x <= w; x += 2) {
      v = v * 0.94 + rand() * 6 - 3;
      const y =
        610 +
        layer * 52 -
        245 * Math.pow(Math.abs(x / w - 0.5) * 2, 1.3) +
        55 * Math.sin(x * 0.009 + layer * 2) +
        20 * Math.sin(x * 0.035 + layer) +
        v;
      c.lineTo(x, y);
    }
    c.lineTo(w, h);
    c.fill();
  }
  for (let k = 0; k < 3; k++) {
    for (let j = 0; j < 105; j++) {
      const x = rand() * w,
        d = Math.abs(x / w - 0.5) * 2,
        y = 772 + 55 * k - d * 72 + rand() * 32;
      pine(
        x,
        y,
        (40 + rand() * 130) * (1 + k * 0.42) * (0.5 + d * 0.55),
        ["#a6c3df", "#7198bc", "#446b92"][k],
      );
    }
    const g = c.createLinearGradient(0, 720, 0, 1000);
    g.addColorStop(0, "#fff");
    g.addColorStop(1, "#a7c9ec");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, h);
    c.quadraticCurveTo(0, 621 + k * 90, w * 0.47, 771 + k * 48);
    c.quadraticCurveTo(1300, 817 + k * 50, w, 625 + k * 100);
    c.lineTo(w, h);
    c.fill();
  }
  for (let i = 0; i < 16; i++) {
    const x = rand() * 215;
    pine(i % 2 ? x : w - x, 930 + rand() * 70, 180 + rand() * 420, "#305579");
  }
}
paint();
let w,
  h,
  flakes = [];
function resize() {
  w = snow.width = innerWidth;
  h = snow.height = innerHeight;
  flakes = Array.from({ length: Math.min(245, w * 0.23) }, (_, i) => ({
    x: rand() * w,
    y: rand() * h,
    r: [0.72, 1.45, 2.85][i % 3],
    p: rand() * 6,
  }));
}
resize();
addEventListener("resize", resize);
let last = 0;
function draw(t) {
  if (!reduce) requestAnimationFrame(draw);
  if (t - last < 33 && t) return;
  last = t;
  s.clearRect(0, 0, w, h);
  for (const f of flakes) {
    const r = f.r;
    s.fillStyle = "rgba(255,255,255," + (0.43 + f.p * 0.08) + ")";
    s.beginPath();
    s.arc(f.x + 12 * Math.sin(t * 0.0006 + f.p), f.y, r, 0, Math.PI * 2);
    s.fill();
    f.y = (f.y + r * 0.38) % h;
  }
}
draw(0);
