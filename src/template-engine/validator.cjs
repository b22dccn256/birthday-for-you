const Ajv = require("ajv");
const { checkCompatibility, conflicts } = require("./compatibility.cjs");
const ajv = new Ajv({ allErrors: true });
const checks = Object.fromEntries(
  ["template", "tokens", "scenes", "card"].map((key) => [
    key,
    ajv.compile(require("../../schemas/" + key + ".schema.json")),
  ]),
);
function validate(type, data) {
  const check = checks[type];
  if (!check(data))
    throw Error(
      type +
        ": " +
        ajv.errorsText(check.errors, { dataVar: type, separator: " · " }),
    );
}
function validateManifest(m) {
  validate("template", m);
  checkCompatibility(m);
  if (
    m.chapters[0] !== "intro" ||
    m.chapters.at(-1) !== "end" ||
    !m.chapters.includes("letter")
  )
    throw Error("chapters cần intro đầu tiên, letter và end cuối cùng");
}
function validateResources(m, { tokens, scenes, sample, credits }) {
  validate("tokens", tokens);
  validate("scenes", scenes);
  validate("card", sample);
  if (
    sample.chapters[0] !== "intro" ||
    sample.chapters.at(-1) !== "end" ||
    !sample.chapters.includes("letter")
  )
    throw Error("sample.chapters cần intro, letter và end");
  if (
    sample.theme !== m.id ||
    (sample.themeVersion ?? 1) !== m.version ||
    conflicts(m, sample).length
  )
    throw Error("sample không tương thích với template hoặc chương đã chọn");
  for (const field of ["author", "source", "commercialRights"])
    if (typeof credits?.[field] !== "string" || !credits[field].trim())
      throw Error("credits." + field);
  const allowed = new Set([
    ...Object.values(m.backgrounds),
    ...(m.stock ?? []),
  ]);
  for (const memory of sample.memories)
    if (!allowed.has(memory.file))
      throw Error(
        "sample.memories: ảnh phải thuộc backgrounds hoặc stock · " +
          memory.file,
      );
  for (const key of Object.keys(m.photoPositions))
    if (!allowed.has(key)) throw Error("photoPositions: " + key);
}
module.exports = { validateManifest, validateResources };
