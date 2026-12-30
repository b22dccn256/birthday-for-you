// Serve the self-contained demo only. Never expose the repository or private builds.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const host = "127.0.0.1";
const port = 4173;
const address = host + ":" + port;
const studio = fs.readFileSync(
  path.join(__dirname, "../dist/studio-demo/index.html"),
);
const server = http.createServer((request, response) => {
  if (
    request.headers.host !== address ||
    request.url !== "/" ||
    !["GET", "HEAD"].includes(request.method)
  )
    return response.writeHead(404).end();
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": studio.length,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  });
  response.end(request.method === "GET" ? studio : undefined);
});
server.once("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? "Cổng 4173 đã được sử dụng. Hãy kiểm tra cửa sổ Studio đang chạy."
      : error.message,
  );
  process.exitCode = 1;
});
server.listen(port, host, () =>
  console.log("Birthday Studio · http://" + address + "/ · Ctrl+C để dừng"),
);
