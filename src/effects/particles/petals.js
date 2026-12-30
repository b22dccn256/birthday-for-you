export function drawPetal(s, f, t, h, speed, i) {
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
  f.y = (f.y + size * 1.05 * speed) % h;
}
