const fs = require("node:fs"),
  path = require("node:path");
const { library } = require("./discover.cjs");
function create(id, root = library) {
  if (typeof id !== "string" || !/^[a-z][a-z0-9-]{0,47}$/.test(id))
    throw Error("Cần ID chữ thường, số và dấu gạch ngang");
  const dir = path.join(root, id);
  if (fs.lstatSync(root).isSymbolicLink())
    throw Error("Thư mục template không được là liên kết");
  if (fs.existsSync(dir)) throw Error("Template đã tồn tại: " + id);
  const base = path.join(library, "winter/v1");
  const read = (name) =>
    JSON.parse(fs.readFileSync(path.join(base, name + ".json"), "utf8"));
  const manifest = {
    ...read("manifest"),
    id,
    family: id,
    status: "draft",
    order: 100,
    name: id[0].toUpperCase() + id.slice(1),
    description: "Mẫu mới · " + id,
  };
  manifest.copy.title = manifest.name;
  const sample = { ...read("sample"), theme: id, id: id + "-demo" };
  fs.mkdirSync(dir);
  const out = path.join(dir, "v1");
  fs.mkdirSync(out);
  fs.mkdirSync(path.join(out, "assets"));
  for (const [name, data] of Object.entries({
    manifest,
    sample,
    tokens: read("tokens"),
    scenes: read("scenes"),
    credits: read("credits"),
  }))
    fs.writeFileSync(
      path.join(out, name + ".json"),
      JSON.stringify(data, null, 2) + "\n",
      { flag: "wx" },
    );
  return out;
}
module.exports = { create };
