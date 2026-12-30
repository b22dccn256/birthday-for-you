const assert = require("node:assert/strict"),
  fs = require("node:fs");
const base = require("../cards/demo/card.json"),
  { prepare } = require("../tools/card.cjs"),
  { render } = require("../build.cjs");
const root = "cards/demo";
const one = base.memories[0];
for (const [patch, field] of [
  [{ schemaVersion: 0 }, "schemaVersion"],
  [{ puzzle: 1 }, "puzzle"],
  [{ surprise: "x".repeat(241) }, "surprise"],
  [{ date: "2001-02-29" }, "date"],
  [{ chapters: ["intro", "letter", "letter", "end"] }, "chapters"],
  [{ memories: [one, one] }, ".id"],
  [{ memories: [{ ...one, file: "photos/missing.jpg" }] }, ".file"],
  [{ memories: [{ ...one, file: "../assets/lake.jpg" }] }, ".file"],
  [{ gifts: [] }, "gifts"],
  [{ links: [["test", "javascript:alert(0)"]] }, "links"],
]) {
  assert.throws(
    () => prepare({ ...base, ...patch }, root),
    (e) => e.message.includes(field),
  );
}
const markers = ["fixture-red", "fixture-green"];
const dir = "test-results/fixtures";
fs.mkdirSync(dir + "/photos", { recursive: true });
const files = ["snow.png", "mittens.png"].map((name, i) => {
  const file = "photos/" + i + ".png";
  fs.copyFileSync("assets/" + name, dir + "/" + file);
  fs.appendFileSync(dir + "/" + file, markers[i]);
  return file;
});
const bytes = files.map((file) => fs.readFileSync(dir + "/" + file, "base64"));
const { readProfile } = require("../tools/profile.cjs");
const copy = readProfile(base);
assert.equal(copy.themeVersion, 1);
assert.equal(base.themeVersion, undefined);
assert.throws(() => readProfile({ ...base, themeVersion: 99 }), /themeVersion/);
assert.throws(() => readProfile({ ...base, theme: "../main" }), /theme/);
const { themes, resolveTheme } = require("../src/themes/registry.cjs");
assert.equal(
  new Set(themes.map((t) => t.id + ":" + t.version)).size,
  themes.length,
);
for (const theme of themes) {
  const legacy = { ...theme.sample };
  delete legacy.themeVersion;
  const pinned = { ...legacy, themeVersion: theme.version };
  if (theme.version === 1)
    assert.deepEqual(prepare(legacy, root), prepare(pinned, root));
  assert.equal(resolveTheme(theme.id, theme.version), theme);
}
assert.deepEqual(readProfile(copy), copy);
copy.memories[0].alt = "edited-copy";
assert.notEqual(one.alt, copy.memories[0].alt);
assert.throws(() => readProfile({ schemaVersion: 2 }), /schemaVersion/);
const reduced = {
  ...base,
  chapters: ["intro", "letter", "end"],
  gifts: [["hidden-voucher", "hidden-terms"]],
  memories: [
    { ...one, file: files[0], alt: "hidden-alt", caption: "hidden-caption" },
  ],
  surprise: "visible-globe",
};
const sent = render(reduced, dir);
for (const marker of [
  ...reduced.gifts.flat(),
  "hidden-alt",
  "hidden-caption",
  bytes[0],
])
  assert(!sent.includes(marker), "Disabled chapter content leaked");
assert(sent.includes("visible-globe"));
for (const file of ["snow", "mittens", "parcel", "FALLBACK", "UNLIT"])
  assert(
    !sent.includes(fs.readFileSync("assets/" + file + ".png", "base64")),
    file + " from hidden chapter",
  );
const draftAssets = {};
prepare(reduced, dir, draftAssets, { draft: true });
assert(draftAssets[files[0]].endsWith(bytes[0]));
const sharedPhoto = {
  ...reduced,
  chapters: ["intro", "letter", "album", "end"],
  memories: [...reduced.memories, { ...reduced.memories[0], id: "second" }],
};
const active = JSON.parse(prepare(sharedPhoto, dir).payload);
assert.equal(active.memories.length, 2);
assert.equal(active.memories[0].src, active.memories[1].src);
assert.deepEqual(active.gifts, []);
for (let i = 0; i < 2; i++) {
  const html = render(
    {
      ...base,
      recipient: markers[i] + "<b>",
      letter: ["</script><script>bad()</script>"],
      theme: i ? "winter" : "amber",
      chapters: i
        ? base.chapters
        : ["intro", "party", "album", "letter", "end"],
      memories: [{ ...one, file: files[i], date: undefined }],
    },
    dir,
  );
  assert(
    html.includes(markers[i] + "&lt;b&gt;") && !html.includes("<script>bad()"),
  );
  assert(
    html.includes(bytes[i]) &&
      !html.includes(bytes[1 - i]) &&
      !html.includes(markers[1 - i]),
  );
  fs.writeFileSync(dir + "/" + i + ".html", html);
}
console.log("Validation and card isolation OK");
