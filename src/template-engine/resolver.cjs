function createRegistry(catalog) {
  const entries = new Map(),
    sharedPhotos = new Set();
  for (const item of catalog) {
    const key = item.id + "@" + item.version;
    if (entries.has(key)) throw Error("Trùng template " + key);
    entries.set(key, item);
    for (const file of [
      ...Object.values(item.backgrounds),
      ...(item.stock ?? []),
    ])
      sharedPhotos.add(file);
  }
  function resolveTheme(id, version = 1) {
    const theme =
      typeof id === "string" &&
      Number.isSafeInteger(version) &&
      entries.get(id + "@" + version);
    if (!theme)
      throw Error(
        "Không hỗ trợ theme hoặc themeVersion. Hãy mở bằng Studio có phiên bản mẫu tương ứng.",
      );
    return theme;
  }
  return { themes: catalog, resolveTheme, sharedPhotos };
}
module.exports = { createRegistry };
