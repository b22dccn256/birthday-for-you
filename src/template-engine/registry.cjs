const { createRegistry } = require("./resolver.cjs");
// Studio receives the validated catalog at build time. Filesystem paths stay in Node.
const source =
  typeof STUDIO_BUILD !== "undefined" && STUDIO_BUILD
    ? require("../../studio/seed.cjs")
    : require("../../tools/templates/discover.cjs").discover();
module.exports = { ...createRegistry(source.catalog), files: source.files };
