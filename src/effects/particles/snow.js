export function drawSnow(s, f, t, h, speed) {
  const opening = document.body.dataset.step === "intro";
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
  f.y = (f.y + r * 0.38 * speed) % h;
}
