const fs = require("node:fs"),
  { shell, background, decorations } = require("../build.cjs"),
  { themes, backgrounds } = require("../src/themes/registry.cjs"),
  { prepare } = require("../tools/card.cjs");
const demo = process.argv.includes("--demo");
const root = demo ? "cards/demo" : "private";
const out = demo ? "dist/studio-demo" : "dist/studio";
const read = (file) => fs.readFileSync(file, "utf8");
const card = JSON.parse(read(root + "/card.json")),
  assets = {};
prepare(card, root, assets, { draft: true });
const sample = JSON.parse(read("cards/demo/card.json"));
const sampleAssets = {};
prepare(sample, "cards/demo", sampleAssets);
const images = {};
for (const theme of themes) {
  for (const file of Object.values(backgrounds(theme))) {
    if (!sampleAssets["shared/" + file]) images[file] ??= background(file);
  }
}
const seed = {
  decor: decorations(),
  springSample: JSON.parse(read("cards/sakura/card.json")),
  sample,
  sampleAssets: demo ? null : sampleAssets,
  card,
  assets,
  shell: shell(),
  images,
};
const code = require("esbuild").buildSync({
  entryPoints: ["studio/editor.js"],
  bundle: true,
  write: false,
  minify: true,
  legalComments: "inline",
}).outputFiles[0].text;
const html = read("studio/index.html")
  .replace("APP_VERSION", require("../package.json").version)
  .replace("/*STYLE*/", () => read("studio/style.css"))
  .replace("/*EDITOR*/", () => code.replace(/<\/script/gi, "<\\/script"))
  .replace("SEED", () => JSON.stringify(seed).replaceAll("<", "\\u003c"));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(out + "/index.html", html);
console.log(out + "/index.html", Buffer.byteLength(html), "bytes");
