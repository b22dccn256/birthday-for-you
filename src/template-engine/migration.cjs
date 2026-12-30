const { resolveTheme } = require("./registry.cjs");
function readProfile(input) {
  if (input?.schemaVersion !== 1)
    throw Error(
      "Hồ sơ thiệp không hợp lệ: schemaVersion (Studio hỗ trợ phiên bản 1)",
    );
  const copy = structuredClone(input);
  copy.themeVersion = resolveTheme(copy.theme, copy.themeVersion).version;
  return copy;
}
module.exports = { readProfile };
