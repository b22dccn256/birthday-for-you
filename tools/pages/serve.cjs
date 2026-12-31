// Serve only the public storefront build. No directory listings or repo files.
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { inside } = require("../../src/template-engine/asset-resolver.cjs");
const site = path.join(__dirname, "../../dist/storefront");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".xml": "application/xml",
  ".json": "application/json",
};
function createServer(root = site, api) {
  return http.createServer((req, res) => {
    const route = req.url.split("?")[0];
    if (api && (route.startsWith("/api/") || route.startsWith("/g/")))
      return api(req, res, route);
    if (
      !["GET", "HEAD"].includes(req.method) ||
      (route.endsWith(".json") &&
        !["/colors.json", "/preview.json"].includes(route)) ||
      !/^\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+\.(?:js|css|html|webp|xml|json))?$/.test(
        route,
      )
    )
      return res.writeHead(404).end();
    try {
      const target = inside(
        root,
        route.slice(1) + (route.endsWith("/") ? "index.html" : ""),
      );
      res.writeHead(200, {
        "Content-Type": types[path.extname(target)],
        "Content-Length": fs.statSync(target).size,
        "Cache-Control": route.startsWith("/art/")
          ? "public, max-age=86400"
          : "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      if (req.method === "HEAD") res.end();
      else fs.createReadStream(target).pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
}
if (require.main === module) {
  createServer().listen(4174, "127.0.0.1", () =>
    console.log("Birthday For You · http://127.0.0.1:4174/"),
  );
}
module.exports = { createServer };
