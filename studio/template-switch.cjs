const { conflicts } = require("../src/template-engine/compatibility.cjs");

// Old v1 cards have no provenance flag. Require a catalog slot AND original bytes.
// Never infer user uploads from a filename alone.
function origin(memory, files, source, image) {
  const slot = source.sample.memories.find((m) => m.id === memory.id);
  if (
    !slot ||
    slot.file !== memory.file ||
    slot.alt !== memory.alt ||
    files[memory.file] !== image(memory.file)
  )
    return "user";
  return "stock";
}
function stageSwitch(card, assets, source, target, image) {
  const issues = conflicts(target, card);
  const candidate = structuredClone(card),
    files = { ...assets };
  candidate.theme = target.id;
  candidate.themeVersion = target.version;
  candidate.chapters = card.chapters.filter((id) =>
    target.chapters.includes(id),
  );
  if (issues.includes("lantern")) candidate.lantern = false;
  if (issues.includes("puzzle")) candidate.puzzle = false;
  let replaced = 0;
  for (const memory of candidate.memories) {
    if (origin(memory, assets, source, image) !== "stock") continue;
    const slot = target.sample.memories.find((item) => item.id === memory.id);
    if (!slot || slot.file === memory.file) continue;
    const data = image(slot.file);
    if (!data || (files[slot.file] && files[slot.file] !== data)) continue;
    memory.file = slot.file;
    memory.alt = slot.alt;
    files[slot.file] = data;
    replaced++;
  }
  return { card: candidate, assets: files, replaced, issues, target };
}
module.exports = { origin, stageSwitch };
