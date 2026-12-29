const demo = process.env.CARD_TEST === "demo";
module.exports = {
  demo,
  results: demo ? "test-results/demo/" : "test-results/",
  count: demo ? 4 : 30,
  file: require("node:path").resolve(
    process.env.STUDIO_EXPORT ||
      (demo ? "dist/demo/index.html" : "dist/tran/index.html"),
  ),
};
