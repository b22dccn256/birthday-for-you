// Local-only audit. Never print private text, URLs or photo bytes.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const profile = JSON.parse(fs.readFileSync("private/card.json", "utf8"));
const demo = fs.readFileSync("dist/demo/index.html", "utf8");
const personal = fs.readFileSync("dist/tran/index.html", "utf8");
const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const values = [
  escape(profile.recipient),
  ...profile.letter.map((line) =>
    escape(line.replaceAll("{recipient}", () => profile.recipient)),
  ),
  ...(profile.links || []).map(([, url]) => escape(url)),
  ...(profile.chapters.includes("present") ? profile.gifts : [])
    .flat()
    .map((s) => JSON.stringify(s).replaceAll("<", "\\u003c")),
  ...(profile.chapters.includes("album") ? profile.memories : [])
    .filter((m) => m.file.startsWith("photos/"))
    .map((m) => fs.readFileSync("private/" + m.file, "base64")),
];
for (const [i, value] of values.entries()) {
  assert(personal.includes(value), "Missing personal item " + i);
  assert(!demo.includes(value), "Unexpected personal item in demo " + i);
}
console.log("Local isolation checks passed:", values.length);
