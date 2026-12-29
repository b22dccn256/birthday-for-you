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
