const fs = require("node:fs"),
  path = require("node:path");
const {
  validateManifest,
  validateResources,
} = require("../../src/template-engine/validator.cjs");
const {
  inside,
  locate,
  key,
  project,
} = require("../../src/template-engine/asset-resolver.cjs");
const library = path.join(project, "templates");
function folders(root) {
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((e) => {
      if (e.isSymbolicLink()) throw Error("Không hỗ trợ liên kết: " + e.name);
      return e.isDirectory() && !e.name.startsWith(".");
    })
    .map((e) => e.name)
    .sort();
}
function discover(root = library) {
  const catalog = [],
    files = new Map();
  for (const id of folders(root)) {
    const versions = folders(path.join(root, id));
    if (!versions.length)
      throw Error(id + ": thiếu thư mục phiên bản và manifest.json");
    for (const version of versions) {
      const dir = id + "/" + version + "/";
      const read = (file) =>
        JSON.parse(fs.readFileSync(inside(root, dir + file), "utf8"));
      try {
        const m = read("manifest.json");
        validateManifest(m);
        if (m.id !== id || version !== "v" + m.version)
          throw Error("id/version không khớp đường dẫn");
        const resources = Object.fromEntries(
          Object.entries(m.resources).map(([k, f]) => [k, read(f)]),
        );
        validateResources(m, resources);
        const backgrounds = {};
        for (const [slot, file] of Object.entries(m.backgrounds)) {
          const name = key(m, file);
          files.set(name, locate(root, m, file));
          backgrounds[slot] = name;
        }
        const stock = (m.stock ?? []).map((file) => {
          const name = key(m, file);
          files.set(name, locate(root, m, file));
          return name;
        });
        for (const memory of resources.sample.memories)
          memory.file = key(m, memory.file);
        const photoPositions = Object.fromEntries(
          Object.entries(m.photoPositions).map(([file, value]) => [
            key(m, file),
            value,
          ]),
        );
        catalog.push({
          ...m,
          ...resources,
          backgrounds,
          stock,
          photoPositions,
        });
      } catch (error) {
        throw Error("Template " + dir + " không hợp lệ · " + error.message);
      }
    }
  }
  if (!catalog.length) throw Error("Không tìm thấy template");
  catalog.sort(
    (a, b) =>
      a.order - b.order || a.id.localeCompare(b.id) || a.version - b.version,
  );
  return { catalog, files };
}
module.exports = { discover, library };
