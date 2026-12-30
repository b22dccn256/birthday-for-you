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
const {
  resolveTheme,
  applyTheme,
  backgrounds,
} = require("./src/themes/registry.cjs");
function decorations() {
  const blossom = read("src/themes/sakura.svg");
  return {
    winter: {
      ornament: '<canvas id="jewel"></canvas>',
      mascot:
        '<img class="man" src="' +
        data("assets/snow.png", "image/png") +
        '" alt="Người tuyết đội mũ len xanh">',
      mittens:
        '<img class="mittens" src="' +
        data("assets/mittens.png", "image/png") +
        '" alt="">',
      stamp: "url(" + data("assets/jewel.png", "image/png") + ")",
      design: "",
    },
    spring: {
      ornament: blossom,
      mascot: "",
      mittens: "",
      stamp: 'url("data:image/svg+xml,' + encodeURIComponent(blossom) + '")',
      design: read("src/themes/sakura.css"),
    },
  };
}
function shell() {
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
    "{{palette}}" +
    ["album", "theme", "responsive", "arrival", "atelier", "lantern", "puzzle"]
      .map((n) => read("src/styles/" + n + ".css"))
      .join("\n");
  let html = read("src/page.html")
    .replace("APP_VERSION", require("./package.json").version)
    .replace(
      "STYLE",
      () =>
        faces +
        css.replace(
          /url\(((?:lake|night)(?:-portrait)?\.jpg|jewel\.png)\)/g,
          (_, f) => {
            if (f === "jewel.png") return "{{stamp}}";
            const slots = backgrounds({ daylight: "lake", evening: "night" });
            const key = Object.keys(slots).find((key) => slots[key] === f);
            return "url({{" + key + "}})";
          },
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
  return html;
}
const background = (file) => data("assets/" + file, "image/jpeg");
function template(themeName, version) {
  const theme = resolveTheme(themeName, version);
  return applyTheme(shell(), theme, background, decorations());
}
function render(card, root) {
  const values = require("./tools/card.cjs").prepare(card, root);
  return require("./tools/profile.cjs").fill(
    template(card.theme, card.themeVersion),
    values,
  );
}
module.exports = { render, template, shell, background, decorations };
if (require.main === module) {
  const demo = process.argv.includes("--demo");
  const sakura = process.argv.includes("--sakura");
  const root = sakura ? "cards/sakura" : demo ? "cards/demo" : "private";
  const output = sakura ? "dist/sakura" : demo ? "dist/demo" : "dist/tran";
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
