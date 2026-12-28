const fs = require("fs"),
  path = require("path"),
  read = (f) => fs.readFileSync(f, "utf8");
const data = (f, mime) =>
  "data:" + mime + ";base64," + fs.readFileSync(f).toString("base64");
function face(file) {
  const font = path.dirname(require.resolve(file));
  return read(require.resolve(file))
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
}
const faces =
  face("@fontsource/be-vietnam-pro/400.css") +
  face("@fontsource/cormorant-garamond/500-italic.css");
const js = require("esbuild").buildSync({
  entryPoints: ["src/main.js"],
  bundle: true,
  loader: { ".jpg": "dataurl", ".webp": "dataurl" },
  write: false,
  minify: true,
  legalComments: "inline",
}).outputFiles[0].text;
const css = ["album", "theme", "responsive", "arrival", "atelier"]
  .map((n) => read("src/styles/" + n + ".css"))
  .join("\n");
let html = read("src/page.html")
  .replace(
    "STYLE",
    () =>
      faces +
      css.replace(
        /url\(((?:lake|night)(?:-portrait)?\.jpg|jewel\.png)\)/g,
        (_, f) =>
          "url(" +
          data("assets/" + f, f.endsWith("jpg") ? "image/jpeg" : "image/png") +
          ")",
      ),
  )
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
  "@fontsource/cormorant-garamond",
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
// GitHub Pages also serves files outside the bundled HTML. Flag leftover photos.
const photoDir = "assets/photos";
const unusedPhotos = fs.readdirSync(photoDir).filter((name) => {
  const file = path.join(photoDir, name);
  if (!fs.statSync(file).isFile()) return true;
  const encoded = fs.readFileSync(file).toString("base64");
  return !encoded || !html.includes("," + encoded);
});
if (unusedPhotos.length) {
  throw new Error(
    "Unbundled files in assets/photos. Move them outside the public project before building: " +
      unusedPhotos.join(", "),
  );
}
fs.writeFileSync("index.html", html);
