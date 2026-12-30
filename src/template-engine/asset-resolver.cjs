const fs = require("node:fs"),
  path = require("node:path");
const project = path.resolve(__dirname, "../..");
function inside(root, file) {
  const target = path.resolve(root, file);
  const rel = path.relative(root, target);
  if (
    fs.lstatSync(root).isSymbolicLink() ||
    !rel ||
    rel.startsWith("..") ||
    path.isAbsolute(rel) ||
    rel.split(path.sep).some((_, i, a) => {
      const item = path.join(root, ...a.slice(0, i + 1));
      return !fs.existsSync(item) || fs.lstatSync(item).isSymbolicLink();
    })
  )
    throw Error("Thiếu tài nguyên hoặc đường dẫn ngoài phạm vi: " + file);
  if (!fs.statSync(target).isFile() || !fs.statSync(target).size)
    throw Error("Tệp trống hoặc không hợp lệ: " + file);
  return target;
}
function locate(root, m, file) {
  if (file.startsWith("shared/"))
    return inside(project, "assets/" + file.slice(7));
  return inside(root, m.id + "/v" + m.version + "/" + file);
}
function key(m, file) {
  return file.startsWith("shared/")
    ? file
    : "shared/" + m.id + "/v" + m.version + "/" + file;
}
function imageData(file) {
  const mime = { ".jpg": "jpeg", ".png": "png", ".webp": "webp" }[
    path.extname(file)
  ];
  const bytes = fs.readFileSync(file);
  if (
    !mime ||
    !(mime === "jpeg"
      ? bytes[0] === 255 && bytes[1] === 216
      : mime === "png"
        ? bytes.toString("ascii", 1, 4) === "PNG"
        : bytes.toString("ascii", 8, 12) === "WEBP")
  )
    throw Error("Ảnh không hợp lệ: " + file);
  return "data:image/" + mime + ";base64," + bytes.toString("base64");
}
module.exports = { inside, locate, key, imageData, project };
