// Public 2.5 entry point. The browser bundle receives the very same catalog.
module.exports = {
  ...require("../template-engine/registry.cjs"),
  ...require("../template-engine/tokens.cjs"),
  backgrounds: (t) =>
    Object.fromEntries(
      Object.entries(t.backgrounds).map(([k, v]) => [k, v.slice(7)]),
    ),
};
