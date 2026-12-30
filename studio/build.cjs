const fs = require("node:fs"),
  { shell, background, decorations, face } = require("../build.cjs"),
  { themes, sharedPhotos } = require("../src/themes/registry.cjs"),
  { prepare } = require("../tools/card.cjs");
const demo = process.argv.includes("--demo");
const root = demo ? "cards/demo" : "private";
const out = demo ? "dist/studio-demo" : "dist/studio";
const read = (file) => fs.readFileSync(file, "utf8");
const card = JSON.parse(read(root + "/card.json")),
  assets = {};
prepare(card, root, assets, { draft: true });
const sample = JSON.parse(read("cards/demo/card.json"));
const images = {};
for (const name of sharedPhotos) {
  if (!assets[name]) images[name] = background(name);
}
const seed = {
  catalog: themes,
  decor: decorations(),
  sample,
  card,
  assets,
  shell: shell(),
  images,
};
const code = require("esbuild").buildSync({
  entryPoints: ["studio/editor.js"],
  bundle: true,
  define: { STUDIO_BUILD: "true" },
  write: false,
  minify: true,
  legalComments: "inline",
}).outputFiles[0].text;
const html = read("studio/index.html")
  .replace("APP_VERSION", require("../package.json").version)
  .replace("STUDIO_START", demo ? "home" : "editor")
  .replace("/*STYLE*/", () =>
    [
      face("@fontsource/be-vietnam-pro/400.css"),
      face("@fontsource/be-vietnam-pro/600.css"),
      read("studio/style.css"),
      read("studio/styles/dashboard.css"),
      read("studio/styles/editor.css"),
      read("studio/styles/mobile.css"),
    ].join("\n"),
  )
  .replace("<!--ART-->", () => read("studio/styles/invitation.svg"))
  .replace("/*EDITOR*/", () => code.replace(/<\/script/gi, "<\\/script"))
  .replace("SEED", () => JSON.stringify(seed).replaceAll("<", "\\u003c"));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(out + "/index.html", html);
console.log(out + "/index.html", Buffer.byteLength(html), "bytes");
