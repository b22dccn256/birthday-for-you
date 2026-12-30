const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const {
  themes,
  resolveTheme,
  files,
} = require("../../src/template-engine/registry.cjs");
const { createRegistry } = require("../../src/template-engine/resolver.cjs");
const { discover } = require("../../tools/templates/discover.cjs");
const { create } = require("../../tools/templates/create.cjs");
const {
  validateManifest,
  validateResources,
} = require("../../src/template-engine/validator.cjs");
const { prepare } = require("../../tools/card.cjs");
const { stageSwitch } = require("../../studio/template-switch.cjs");
const { imageData } = require("../../src/template-engine/asset-resolver.cjs");
const { readProfile } = require("../../tools/profile.cjs");
const legacy = require("../../cards/demo/card.json");
const winter = resolveTheme("winter");
const next = { ...winter, version: 2 };
const registry = createRegistry([next, winter]);
assert.equal(registry.resolveTheme("winter"), winter);
assert.equal(registry.resolveTheme("winter", 2), next);
assert.throws(() => createRegistry([...themes, winter]), /Trùng/);
for (const version of [null, 0, "1", 99])
  assert.throws(() => resolveTheme("winter", version), /themeVersion/);
assert.equal(readProfile(legacy).themeVersion, 1);
assert.equal(legacy.themeVersion, undefined);
const manifest = require("../../templates/winter/v1/manifest.json");
for (const patch of [
  { manifestVersion: 2 },
  { id: "../a" },
  { chapters: ["intro", "end"] },
  { compatibility: { minEngineVersion: "2.70.0", cardSchemaVersions: [1] } },
  { backgrounds: { ...manifest.backgrounds, dawn: "shared/../private.jpg" } },
  { resources: { ...manifest.resources, tokens: "../tokens.json" } },
])
  assert.throws(() => validateManifest({ ...manifest, ...patch }));
for (const patch of [
  { tokens: { ...winter.tokens, note: -1 } },
  { tokens: { ...winter.tokens, filter: "url(https://example.org)" } },
  {
    tokens: {
      ...winter.tokens,
      colors: { ...winter.tokens.colors, ink: "red" },
    },
  },
  {
    scenes: { ...winter.scenes, intro: { renderer: "anything", icon: "star" } },
  },
  { sample: { ...winter.sample, themeVersion: 4 } },
  { credits: {} },
])
  assert.throws(() => validateResources(manifest, { ...winter, ...patch }));
const assets = {};
prepare(legacy, "cards/demo", assets, { draft: true });
const original = readProfile(legacy);
original.voice = { file: "audio/test.wav", transcript: "Đã gửi" };
assets[original.voice.file] = "data:audio/wav;base64,AAAA";
original.memories[0].caption = "Đã sửa";
original.memories[1].alt = "Mô tả riêng";
original.memories[2].focus = 71;
const custom = original.memories[3].file;
assets[custom] = "data:image/jpeg;base64,AAAA";
const snapshot = structuredClone({ card: original, assets });
const image = (file) => imageData(files.get(file));
const candidate = stageSwitch(
  original,
  assets,
  resolveTheme("amber"),
  resolveTheme("sakura"),
  image,
);
assert.deepEqual(snapshot, { card: original, assets });
assert.equal(candidate.replaced, 2);
assert.equal(candidate.card.memories[0].caption, "Đã sửa");
assert.equal(candidate.card.memories[2].focus, 71);
for (const i of [1, 3])
  assert.deepEqual(candidate.card.memories[i], original.memories[i]);
for (const k of [
  "recipient",
  "date",
  "sender",
  "letter",
  "voice",
  "gifts",
  "chapters",
])
  assert.deepEqual(candidate.card[k], original[k]);
assert.equal(candidate.assets[custom], assets[custom]);
const restricted = {
  ...winter,
  chapters: ["intro", "letter", "end"],
  capabilities: { ...winter.capabilities, voice: false },
};
const conflict = stageSwitch(
  original,
  assets,
  resolveTheme("amber"),
  restricted,
  image,
);
assert.deepEqual(conflict.issues, ["album", "party", "present", "voice"]);
assert.deepEqual(conflict.card.chapters, restricted.chapters);
assert.deepEqual(snapshot, { card: original, assets });
fs.mkdirSync("test-results/templates", { recursive: true });
const root = fs.mkdtempSync("test-results/templates/fixture-");
assert.throws(() => create("../escape", root));
const folder = create("galaxy", root);
assert.throws(() => create("galaxy", root));
const sample = discover(root).catalog[0];
assert.equal(sample.id, "galaxy");
assert.deepEqual(sample.tokens, winter.tokens);
const change = (file, patch) =>
  fs.writeFileSync(path.join(folder, file + ".json"), JSON.stringify(patch));
const m = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json")));
m.backgrounds.dawn = "assets/orbit.jpg";
const data = sample.sample;
data.memories[0].file = m.backgrounds.dawn;
change("manifest", m);
change("sample", data);
assert.throws(() => discover(root), /orbit.jpg/);
fs.copyFileSync("assets/lake.jpg", path.join(folder, m.backgrounds.dawn));
const fresh = discover(root);
assert.equal(
  fresh.catalog[0].sample.memories[0].file,
  "shared/galaxy/v1/assets/orbit.jpg",
);
assert(fresh.files.has(fresh.catalog[0].sample.memories[0].file));
fs.mkdirSync(path.join(root, "galaxy", "v2"));
assert.throws(() => discover(root), /manifest.json/);
console.log(
  "Registry, revisions, compatibility, stock origin, custom assets and discovery OK",
);
