// This map only includes registered backgrounds and the renderer's fixed artwork.
const { files } = require("../src/themes/registry.cjs");
const { decorations } = require("../build.cjs");
const { hash } = require("./common.cjs");
const sharp = require("sharp");
function url(name) {
  return (
    "/art/" +
    Buffer.from(hash(name), "base64url").toString("hex").slice(0, 24) +
    ".webp"
  );
}
async function generate(out) {
  const sources = new Map(files);
  decorations((name) => {
    sources.set(name, name);
    return url(name);
  });
  for (const [name, file] of sources) {
    const data = await sharp(file)
      .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
    out(url(name).slice(1), data);
  }
}
module.exports = { url, generate };
