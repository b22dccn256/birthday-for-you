const engineVersion = "2.6.0";
function checkCompatibility(manifest) {
  const supported = engineVersion.split(".").map(Number);
  const delta = manifest.compatibility.minEngineVersion
    .split(".")
    .map((v, i) => Number(v) - supported[i])
    .find((n) => n !== 0);
  if (delta > 0 || !manifest.compatibility.cardSchemaVersions.includes(1))
    throw Error(
      "Phiên bản không tương thích với engine " +
        engineVersion +
        " và schemaVersion 1",
    );
}
function conflicts(theme, card) {
  const issues = card.chapters.filter((id) => !theme.chapters.includes(id));
  if (card.voice && !theme.capabilities.voice) issues.push("voice");
  if (
    card.chapters.includes("album") &&
    card.puzzle !== false &&
    !theme.capabilities.puzzle
  )
    issues.push("puzzle");
  if (card.lantern !== false && !theme.capabilities.lantern)
    issues.push("lantern");
  return issues;
}
module.exports = { engineVersion, checkCompatibility, conflicts };
