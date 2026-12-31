const { render } = require("./card.cjs");
const QRCode = require("qrcode");
const { failure } = require("./common.cjs");
function send(res, mime, body) {
  res.setHeader("Content-Type", mime);
  res.end(body);
}
function deliver(pub, route, res) {
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  const match = route.match(/^\/g\/([\w-]{43})(?:\/(view|create))?$/);
  const html = "text/html; charset=utf-8";
  const layout = (text) =>
    '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Thiệp gửi bạn</title><link rel="icon" href="data:,"><style>body{margin:0;display:flex;flex-direction:column;height:100vh;height:100dvh;background:#fff6f0;color:#532037;text-align:center;font:16px system-ui}main{margin:auto;padding:20px;max-width:32rem}iframe{width:100%;border:0;flex:1}footer{font-size:13px;padding:10px 4px max(10px,env(safe-area-inset-bottom))}a{color:#962341;padding:9px}</style>' +
    text +
    "</html>";
  let item;
  try {
    if (match) item = pub.read(match[1]);
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  if (!item) {
    res.statusCode = 404;
    return send(
      res,
      html,
      layout(
        "<main><h1>Thiệp không còn khả dụng</h1><p>Liên kết có thể đã hết hạn hoặc được người gửi thu hồi.</p></main>",
      ),
    );
  }
  if (item.scheduled > Date.now()) {
    res.statusCode = 403;
    return send(
      res,
      html,
      layout(
        "<main><h1>Một bất ngờ đang chờ bạn</h1><p>Mở lại từ " +
          new Date(item.scheduled).toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
          }) +
          ' (giờ Việt Nam).</p><a href="">Mở lại</a></main>',
      ),
    );
  }
  if (match[2] === "create") {
    pub.mark(item.id, "referred");
    res.setHeader(
      "Set-Cookie",
      "bfy_ref=1; HttpOnly; SameSite=Lax; Path=/api/event; Max-Age=3600",
    );
    return res.writeHead(303, { Location: "/" }).end();
  }
  if (match[2] === "view") {
    res.setHeader(
      "Content-Security-Policy",
      "sandbox allow-scripts allow-downloads; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data:; media-src data: blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
    );
    const card = render(JSON.parse(item.payload), true);
    pub.mark(item.id, "opened");
    return send(res, html, card);
  }
  const footer =
    item.tier === "FREE"
      ? `<style>body{background:#200f20}footer{color:#fff1d5;font-size:13px;padding:0 4px env(safe-area-inset-bottom);display:flex;align-items:center;justify-content:center;flex-wrap:wrap;column-gap:16px}footer b{display:inline-flex;align-items:center;gap:6px;font:italic 600 16px Georgia,serif}footer a{display:inline-flex;align-items:center;color:#ffda9f;min-height:44px;box-sizing:border-box;padding:0 3px;text-underline-offset:3px}</style>
       <footer><b><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#fb9db0" d="M1 6h22v15H1z"/><path fill="#ffdec0" d="M1 6l11 9L23 6Z"/><path fill="#aa244b" d="M12 17C3 11 10 8 12 12C14 8 21 11 12 17"/></svg>Birthday For You</b>
       <a href="${route}/create">Tạo thiệp của bạn</a></footer>`
      : `<footer><a href="${route}/create">Tạo thiệp tặng người thương</a></footer>`;
  return send(
    res,
    html,
    layout(
      '<iframe title="Thiệp sinh nhật" sandbox="allow-scripts allow-downloads" src="' +
        route +
        '/view"></iframe>' +
        footer,
    ),
  );
}
async function attachment(pub, id, owner, type, origin, res) {
  if (type === "html") {
    const content = pub.download(owner, id);
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Birthday-For-You.html"',
    );
    return send(res, "text/html; charset=utf-8", content);
  }
  if (!owner) throw failure(404, "Không tìm thấy thiệp.");
  pub.read(id, owner);
  const png = await QRCode.toBuffer(origin + "g/" + id, {
    width: 800,
    margin: 4,
    errorCorrectionLevel: "M",
  });
  res.setHeader("Content-Disposition", 'inline; filename="Thiep-QR.png"');
  return send(res, "image/png", png);
}
module.exports = { deliver, attachment };
