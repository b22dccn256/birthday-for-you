const fs = require("node:fs"),
  path = require("node:path");
const profile = require("./profile.cjs");
function prepare(card, root, assets = {}, options) {
  return profile.prepare(
    card,
    (name, field) => {
      const shared = name.startsWith("shared/");
      const base = shared ? "assets" : root;
      const file = path.join(base, shared ? path.basename(name) : name);
      if (
        !fs.existsSync(file) ||
        !fs.realpathSync(file).startsWith(fs.realpathSync(base) + path.sep) ||
        !fs.statSync(file).isFile() ||
        !fs.statSync(file).size
      )
        throw Error(field + " " + name);
      const mime = {
        jpg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
        mp3: "audio/mpeg",
        wav: "audio/wav",
        m4a: "audio/mp4",
      }[path.extname(file).slice(1).toLowerCase()];
      return (assets[name] =
        "data:" + mime + ";base64," + fs.readFileSync(file, "base64"));
    },
    options,
  );
}
module.exports = { prepare };
