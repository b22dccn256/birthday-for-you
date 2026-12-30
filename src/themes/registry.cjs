const chapters = ["intro", "album", "party", "letter", "present", "end"];
// Keep earlier entries when a new revision ships. Unversioned v1 cards use revision 1.
const themes = [
  {
    id: "winter",
    version: 1,
    name: "Hồ băng",
    chapters,
    ...require("./winter.js"),
  },
  {
    id: "amber",
    version: 1,
    name: "Nắng ấm",
    chapters,
    ...require("./amber.js"),
  },
  {
    id: "sakura",
    version: 1,
    name: "Sakura Memories",
    chapters,
    ...require("./sakura.js"),
  },
];
function resolveTheme(id, version = 1) {
  const theme = themes.find((t) => t.id === id && t.version === version);
  if (!theme)
    throw Error(
      "Không hỗ trợ theme hoặc themeVersion. Hãy mở bằng Studio có phiên bản mẫu tương ứng.",
    );
  return theme;
}
function backgrounds(theme) {
  return {
    dawn: theme.daylight + ".jpg",
    portrait: theme.daylight + "-portrait.jpg",
    dusk: theme.evening + ".jpg",
    evening: theme.evening + "-portrait.jpg",
  };
}
const sharedPhotos = new Set(
  themes.flatMap((theme) =>
    Object.values(backgrounds(theme)).map((file) => "shared/" + file),
  ),
);
function applyTheme(shell, theme, image, decor) {
  const values = {
    palette: ` :root{--ink:${theme.ink};--glass:${theme.glass};--frozen:${theme.frozen};--night:${theme.night}} #dawn:before,#sky:before{filter:${theme.filter}} `,
    ...backgrounds(theme),
  };
  return shell.replace(
    /\{\{(palette|dawn|portrait|dusk|evening|ornament|mascot|mittens|stamp|design)\}\}/g,
    (_, key) => {
      if (key === "palette") return values.palette;
      if (Object.hasOwn(values, key)) return image(values[key]);
      return decor[theme.petals ? "spring" : "winter"][key];
    },
  );
}
module.exports = {
  themes,
  resolveTheme,
  backgrounds,
  applyTheme,
  sharedPhotos,
};
