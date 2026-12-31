const fs = require("node:fs");
const path = require("node:path");
const { face } = require("../build.cjs");
const catalog = require("./catalog.json");

const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const js = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
function check(config) {
  const problems = [];
  if (!config.confirmed) problems.push("Chưa chốt bảng giá");
  const { zalo, messenger, email } = config.contact;
  if (!/^https:\/\/zalo\.me\/[a-zA-Z0-9._-]+\/?$/.test(zalo))
    problems.push("Thiếu link https://zalo.me/...");
  if (!/^https:\/\/m\.me\/[a-zA-Z0-9._-]+\/?$/.test(messenger))
    problems.push("Thiếu link https://m.me/...");
  if (!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))
    problems.push("Thiếu email nhận đơn");
  if (
    config.packages.some((p) => !Number.isSafeInteger(p.price) || p.price <= 0)
  )
    throw Error("Giá gói không hợp lệ");
  return problems;
}

function build(config, root, release = false) {
  const problems = check(config);
  if (release && problems.length) throw Error(problems.join(" · "));
  // A preview must never contact real accounts.
  const data = {
    ...config,
    live: release,
    contact: release ? config.contact : {},
  };
  const license = ["be-vietnam-pro", "cormorant-garamond"]
    .map((name) =>
      fs.readFileSync(
        path.join(
          path.dirname(require.resolve("@fontsource/" + name + "/400.css")),
          "LICENSE",
        ),
        "utf8",
      ),
    )
    .join("\n");
  const fonts =
    "/*\n" +
    license +
    "\n*/\n" +
    face("@fontsource/be-vietnam-pro/400.css") +
    face("@fontsource/be-vietnam-pro/600.css") +
    face("@fontsource/cormorant-garamond/500-italic.css");
  const card = read("card.html").replace("/*FONT*/", () => fonts);
  const withMerchant = fs.existsSync(path.join(__dirname, "merchant.html"));
  for (const name of withMerchant ? ["store", "merchant"] : ["store"]) {
    const folder = path.join(root, name === "store" ? "shop" : "merchant");
    const script =
      "const catalog = " +
      js(data) +
      ";\nconst cardShell = " +
      js(card) +
      ";\n" +
      read("shared.js") +
      "\n" +
      read(name + ".js");
    const html = read(name + ".html")
      .replace("/*CSS*/", () => fonts + read("style.css"))
      .replace("/*JS*/", () => script.replace(/<\/script/gi, "<\\/script"));
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "index.html"), html);
  }
  console.log(
    release ? "Bản nhận đơn" : "Bản thử · không gửi đơn",
    path.join(root, "shop/index.html"),
  );
  if (withMerchant)
    console.log("Công cụ nội bộ", path.join(root, "merchant/index.html"));
  if (problems.length) console.log(problems.join(" · "));
}
if (require.main === module) {
  try {
    build(
      {
        ...catalog,
        contact: {
          zalo: process.env.SHOP_ZALO || catalog.contact.zalo,
          messenger: process.env.SHOP_MESSENGER || catalog.contact.messenger,
          email: process.env.SHOP_EMAIL || catalog.contact.email,
        },
      },
      "dist",
      process.argv.includes("--live"),
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { check, build };
