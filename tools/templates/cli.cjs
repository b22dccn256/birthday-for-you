const fs = require("node:fs");
const { create } = require("./create.cjs");
async function run() {
  const [command, query] = process.argv.slice(2);
  if (command === "create") {
    console.log(create(query));
    return;
  }
  const { themes, files } = require("../../src/template-engine/registry.cjs");
  const { prepare } = require("../card.cjs");
  const { imageData } = require("../../src/template-engine/asset-resolver.cjs");
  const selected = themes.filter(
    (t) => !query || query === t.id || query === t.id + "@" + t.version,
  );
  if (!selected.length) throw Error("Không có mẫu " + query);
  if (command === "list") {
    for (const t of selected)
      console.log(t.id + "@" + t.version, t.name, t.family, t.status);
    return;
  }
  if (
    ![
      "validate",
      "build",
      "preview",
      "test",
      "benchmark",
      "check-all",
    ].includes(command)
  )
    throw Error("Lệnh không hợp lệ");
  for (const t of selected) {
    prepare(t.sample, ".");
    for (const name of new Set([...Object.values(t.backgrounds), ...t.stock]))
      imageData(files.get(name));
    console.log("OK", t.id + "@" + t.version);
  }
  if (command === "validate") return;
  if (command === "check-all") require("../../tests/templates/registry.cjs");
  const { render } = require("../../build.cjs");
  for (const t of selected) {
    const dir = "dist/templates/" + t.id + "/v" + t.version;
    fs.mkdirSync(dir, { recursive: true });
    const file = dir + "/index.html";
    const html = render(t.sample, ".");
    fs.writeFileSync(file, html);
    console.log(file, Buffer.byteLength(html), "bytes");
    if (command !== "build")
      await require("./preview.cjs").inspect(t, dir, command);
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
