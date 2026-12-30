export function drawStar(s, f, t) {
  const size = f.r * (1.4 + 0.8 * Math.sin(t * 0.0015 + f.p));
  s.save();
  s.translate(f.x, f.y);
  s.fillStyle = "#ffedb6";
  s.globalAlpha = 0.45 + 0.3 * Math.sin(t * 0.0015 + f.p);
  s.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      r = i % 2 ? size * 0.26 : size;
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.fill();
  s.restore();
}
