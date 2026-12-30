import { lightMode } from "../core/quality.js";
import { card } from "../config.js";
export function finale() {
  const canvas = document.querySelector("#stars"),
    ctx = canvas.getContext("2d"),
    reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Render a low-resolution curtain of vertical light shafts, then mirror it on the lake.
  const veil = document.querySelector("#aurora"),
    light = veil.getContext("2d");
  if (!ctx || !light) return;
  veil.width = 720;
  veil.height = 450;
  let prev = -100;
  function curtain(time) {
    light.clearRect(0, 0, 720, 450);
    for (let j = 0; j < 2; j++) {
      const gradient = light.createLinearGradient(0, -180, 0, 22);
      gradient.addColorStop(0, "#11338600");
      gradient.addColorStop(0.58, j ? "#476eff3b" : "#36b7ff50");
      gradient.addColorStop(0.886, j ? "#99afffaf" : "#59ecedcd");
      gradient.addColorStop(1, "#9eefff00");
      const stride = lightMode() ? 4 : 2;
      for (let x = 0; x < 720; x += stride) {
        const u = x / 720,
          t = time * 0.15 + j * 2.6;
        const y =
          155 +
          53 * Math.sin(u * 5 + t) +
          22 * Math.sin(10 * u + t * 0.6) +
          5 * Math.cos(u * 29 + t) +
          j * 37;
        light.setTransform(1, 0, Math.cos(3 * u + t) * 0.24, 1, x, y);
        light.globalAlpha =
          (0.62 + 0.16 * Math.sin(x * 0.8 + t) + 0.12 * Math.cos(x * 0.29)) *
          (0.7 + 0.3 * Math.cos(15 * u + t));
        light.fillStyle = gradient;
        light.fillRect(0, -180, stride + 0.5, 202);
      }
    }
    light.resetTransform();
    light.globalAlpha = 0.29;
    light.save();
    light.translate(0, 450);
    light.scale(1, -0.41);
    light.drawImage(veil, 0, 0, 720, 265, 0, 0, 720, 265);
    light.restore();
  }
  const off = document.createElement("canvas");
  off.width = 900;
  off.height = 190;
  const c = off.getContext("2d");
  c.font = 'italic 500 128px "Cormorant Garamond"';
  c.textAlign = "center";
  c.fillText("Happy Birthday", 450, 133);
  const data = c.getImageData(0, 0, 900, 190).data,
    points = [];
  for (let y = 0; y < 190; y += 2)
    for (let x = 0; x < 900; x += 2)
      if (data[(y * 900 + x) * 4 + 3] > 80)
        points.push([x, y, Math.random() * 6.28]);
  canvas.width = 1200;
  canvas.height = 560;
  let start = performance.now(),
    id;
  function draw(t) {
    const sec = reduce ? 2.8 : (t - start) / 1000,
      k = Math.max(0, 1 - sec / 1.9) ** 3;
    if (t - prev > 65) {
      if (card.scenes.end.renderer==="aurora") curtain(sec);
      prev = t;
    }
    ctx.clearRect(0, 0, 1200, 560);
    for (let i = 0; i < 4; i++) {
      let u = (sec - i * 1.19) / 2.1;
      if (u > 1 || u < 0 || reduce) continue;
      ctx.fillStyle = ["#a7deff", "#fff", "#c7fff9"][i % 3];
      ctx.globalAlpha = 1 - u;
      for (let n = 0; n < (lightMode() ? 60 : 135); n++) {
        let d = (1 - (1 - u) ** 4) * (60 + (n % 7) * 12),
          a = n * 2.4;
        ctx.fillRect(
          [155, 1020, 310, 895][i] + Math.cos(a) * d,
          [160, 120, 110, 182][i] + Math.sin(a) * d + 100 * u * u,
          3,
          3,
        );
      }
    }
    ctx.fillStyle = "#fff";
    for (const [x, y, a] of points) {
      ctx.globalAlpha = 0.76 + 0.23 * Math.sin(a + sec * 3);
      ctx.fillRect(
        150 + x + k * 450 * Math.cos(a),
        190 + y + k * 280 * Math.sin(a),
        3,
        3,
      );
    }
    if (!reduce) id = requestAnimationFrame(loop);
  }
  let last = 0;
  function loop(t) {
    if (t - last < (t - start < 6000 ? 31 : 70)) {
      id = requestAnimationFrame(loop);
      return;
    }
    last = t;
    draw(t);
  }
  draw(start);
  return () => cancelAnimationFrame(id);
}
