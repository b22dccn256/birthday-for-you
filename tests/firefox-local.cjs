// Keep the revision selected by this project's Playwright. Never substitute a system build.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const local = path.resolve(__dirname, "../test-results/playwright-windows");

function options(firefox) {
  if (process.platform !== "win32" || process.env.PLAYWRIGHT_BROWSERS_PATH)
    return {};
  const installed = firefox.executablePath();
  const cache = path.resolve(installed, "../../..");
  const executablePath = path.join(local, path.relative(cache, installed));
  if (!fs.existsSync(executablePath)) return {};
  console.log("Firefox · project-local Playwright cache");
  return { executablePath };
}

if (require.main === module) {
  const cli = path.join(
    path.dirname(require.resolve("playwright-core/package.json")),
    "cli.js",
  );
  const env = { ...process.env };
  if (process.platform === "win32" && !env.PLAYWRIGHT_BROWSERS_PATH)
    env.PLAYWRIGHT_BROWSERS_PATH = local;
  execFileSync(process.execPath, [cli, "install", "firefox"], {
    env,
    stdio: "inherit",
  });
}
module.exports = { options };
