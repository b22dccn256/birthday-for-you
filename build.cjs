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
function render(card, root) {
  const values = require("./tools/card.cjs").prepare(card, root);
  const theme = require("./src/themes/" + card.theme + ".js");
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
  const css =
    ` :root{--ink:${theme.ink};--glass:${theme.glass};--frozen:${theme.frozen};--night:${theme.night}} #dawn:before,#sky:before{filter:${theme.filter}} ` +
    ["album", "theme", "responsive", "arrival", "atelier"]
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
            data(
              "assets/" +
                f
                  .replace(/^lake/, theme.daylight)
                  .replace(/^night/, theme.evening),
              f.endsWith("jpg") ? "image/jpeg" : "image/png",
            ) +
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
  html = html.replace(/\{\{([a-z]+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw Error(key);
    return values[key];
  });
  return html;
}
module.exports = { render };
if (require.main === module) {
  const demo = process.argv.includes("--demo");
  const root = demo ? "cards/demo" : "private";
  const output = demo ? "dist/demo" : "dist/tran";
  if (!fs.existsSync(root + "/card.json"))
    throw Error(
      "Thiếu " + root + "/card.json. Dùng npm run build:demo để dựng bản mẫu.",
    );
  const card = JSON.parse(read(root + "/card.json"));
  const html = render(card, root);
  const bytes = Buffer.byteLength(html);
  const baseline = demo ? 5753882 : 6965827;
  if (bytes > baseline * 1.1)
    console.warn(
      "Dung lượng HTML tăng hơn 10% so với mốc 2.0:",
      baseline,
      "bytes",
    );
  const photos = card.memories;
  const photoBytes = photos.reduce(
    (sum, m) =>
      sum +
      fs.statSync(
        m.file.startsWith("shared/")
          ? path.join("assets", path.basename(m.file))
          : path.join(root, m.file),
      ).size,
    0,
  );
  console.log(photos.length, "ảnh:", photoBytes, "bytes");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(output + "/index.html", html);
  console.log(output + "/index.html", Buffer.byteLength(html), "bytes");
}
