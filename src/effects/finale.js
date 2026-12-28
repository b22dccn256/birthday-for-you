export function finale() {
  const canvas = document.querySelector("#stars"),
    ctx = canvas.getContext("2d"),
    reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const off = document.createElement("canvas");
  off.width = 900;
  off.height = 190;
  const c = off.getContext("2d");
  c.font = 'italic 122px "Times New Roman"';
  c.textAlign = "center";
  c.fillText("Happy Birthday", 450, 133);
  const data = c.getImageData(0, 0, 900, 190).data,
    points = [];
  for (let y = 0; y < 190; y += 3)
    for (let x = 0; x < 900; x += 3)
      if (data[(y * 900 + x) * 4 + 3] > 80)
        points.push([x, y, Math.random() * 6.28]);
  canvas.width = 1200;
  canvas.height = 560;
  let start = performance.now(),
    id;
  function draw(t) {
    const sec = reduce ? 2.8 : (t - start) / 1000,
      k = Math.max(0, 1 - sec / 1.9) ** 3;
    ctx.clearRect(0, 0, 1200, 560);
    for (let i = 0; i < 6; i++) {
      let u = ((sec + i * 0.64) % 3.8) / 2.2;
      if (u > 1) continue;
      ctx.fillStyle = ["#a7deff", "#fff", "#c7fff9"][i % 3];
      ctx.globalAlpha = 1 - u;
      for (let n = 0; n < 135; n++) {
        let d = (1 - (1 - u) ** 4) * (60 + (n % 7) * 12),
          a = n * 2.4;
        ctx.fillRect(
          115 + i * 191 + Math.cos(a) * d,
          165 + (i % 3) * 90 + Math.sin(a) * d + 100 * u * u,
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
    if (!reduce) id = requestAnimationFrame(draw);
  }
  draw(start);
  return () => cancelAnimationFrame(id);
}
