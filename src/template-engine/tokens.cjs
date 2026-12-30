function applyTheme(shell, theme, image, decor, chapters = theme.chapters) {
  const { colors, filter, typography } = theme.tokens;
  const palette =
    ":root{" +
    Object.entries(colors)
      .map(([k, v]) => "--" + k + ":" + v)
      .join(";") +
    ";--heading:'" +
    typography.heading +
    "';--body:'" +
    typography.body +
    "'} #dawn:before,#sky:before{filter:" +
    filter +
    "}";
  const intro = decor[theme.scenes.intro.renderer],
    album = decor[theme.scenes.album.renderer];
  const slots = {
    palette,
    ...intro,
    ...album,
    design: intro.design + album.design,
    ...decor.fallbacks,
  };
  if (!chapters.includes("party")) slots.fallback = slots.unlit = "";
  if (!chapters.includes("present")) slots.parcel = "";
  if (!chapters.includes("album")) slots.mascot = slots.mittens = "";
  return shell.replace(
    /\{\{(palette|dawn|portrait|dusk|evening|ornament|mascot|mittens|stamp|design|parcel|fallback|unlit)\}\}/g,
    (_, key) =>
      Object.hasOwn(theme.backgrounds, key)
        ? image(theme.backgrounds[key])
        : slots[key],
  );
}
module.exports = { applyTheme };
