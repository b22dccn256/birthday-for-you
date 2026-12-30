// Local check against tracked legacy photos. Never log filenames or bytes.
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const paths = execFileSync("git", ["ls-files", "-z", "--", "assets/photos"])
  .toString()
  .split("\0")
  .filter(Boolean);
if (!paths.length) throw Error("No legacy photos to compare");
const pages = [
  "index.html",
  "dist/demo/index.html",
  ...(fs.existsSync("dist/sakura/index.html")
    ? ["dist/sakura/index.html"]
    : []),
  "dist/studio-demo/index.html",
  ...require("../src/template-engine/registry.cjs")
    .themes.map(
      (t) => "dist/templates/" + t.id + "/v" + t.version + "/index.html",
    )
    .filter((f) => fs.existsSync(f)),
  ...(process.argv.includes("--ten") ? ["test-results/media/ten.html"] : []),
].map((path) => fs.readFileSync(path, "utf8"));
let hits = 0;
for (const file of paths) {
  const encoded = fs.readFileSync(file, "base64");
  if (encoded && pages.some((page) => page.includes(encoded))) hits++;
}
console.log("Legacy photos checked:", paths.length, "matches:", hits);
if (hits) process.exitCode = 1;
