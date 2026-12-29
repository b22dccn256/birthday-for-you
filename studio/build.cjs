const fs = require("node:fs"),
  { template } = require("../build.cjs"),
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
const seed = {
  sample,
  sampleAssets: demo ? null : sampleAssets,
  card,
  assets,
  templates: { winter: template("winter"), amber: template("amber") },
};
const code = require("esbuild").buildSync({
  entryPoints: ["studio/editor.js"],
  bundle: true,
  write: false,
  minify: true,
  legalComments: "inline",
}).outputFiles[0].text;
const html = read("studio/index.html")
  .replace("/*STYLE*/", () => read("studio/style.css"))
  .replace("/*EDITOR*/", () => code.replace(/<\/script/gi, "<\\/script"))
  .replace("SEED", () => JSON.stringify(seed).replaceAll("<", "\\u003c"));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(out + "/index.html", html);
console.log(out + "/index.html", Buffer.byteLength(html), "bytes");
