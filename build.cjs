const fs = require("fs"),
  path = require("path"),
  read = (f) => fs.readFileSync(f, "utf8");
const data = (f, mime) =>
  "data:" + mime + ";base64," + fs.readFileSync(f).toString("base64");
const font = path.dirname(
  require.resolve("@fontsource/be-vietnam-pro/400.css"),
);
const faces = read(path.join(font, "400.css"))
  .split("@font-face")
  .filter((s) => /-(latin|vietnamese)-/.test(s) && !s.includes("latin-ext"))
  .map(
    (s) =>
      "@font-face" +
      s.replace(
        /url\(\.\/files\/([^)]*)\)/g,
        (_, f) =>
          "url(" + data(path.join(font, "files", f), "font/woff2") + ")",
      ),
  )
  .join("\n");
const js = require("esbuild").buildSync({
  entryPoints: ["src/main.js"],
  bundle: true,
  loader: { ".jpg": "dataurl" },
  write: false,
  minify: true,
  legalComments: "inline",
}).outputFiles[0].text;
const css = ["album", "theme", "responsive"]
  .map((n) => read("src/styles/" + n + ".css"))
  .join("\n");
let html = read("src/page.html")
  .replace("STYLE", () => faces + css)
  .replace("CODE", () => js.replaceAll("</script", "<\\/script"))
  .replace(
    /src="([\w]+\.png)"/g,
    (_, f) => 'src="' + data("assets/" + f, "image/png") + '"',
  );
for (const name of [
  "three",
  "motion",
  "motion-dom",
  "motion-utils",
  "framer-motion",
  "@fontsource/be-vietnam-pro",
  "lucide",
]) {
  let dir = path.dirname(require.resolve(name));
  while (
    !fs.existsSync(path.join(dir, "LICENSE")) &&
    !fs.existsSync(path.join(dir, "LICENSE.md"))
  ) {
    if (path.dirname(dir) === dir) throw Error(name);
    dir = path.dirname(dir);
  }
  html +=
    "\n<!-- " +
    name +
    "\n" +
    read(
      path.join(
        dir,
        fs.existsSync(path.join(dir, "LICENSE")) ? "LICENSE" : "LICENSE.md",
      ),
    ).replaceAll("--", "—") +
    " -->";
}
fs.writeFileSync("index.html", html);
