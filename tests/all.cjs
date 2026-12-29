const { execFileSync } = require("node:child_process");
process.env.CARD_TEST = process.argv.includes("--demo") ? "demo" : "personal";
for (const test of [
  "config",
  "offline",
  "audio",
  "lantern",
  "puzzle",
  "release",
  "journey",
  "arrival",
  "chapters",
]) {
  console.log("Testing", process.env.CARD_TEST, test);
  execFileSync(process.execPath, ["tests/" + test + ".cjs"], {
    stdio: "inherit",
  });
}
