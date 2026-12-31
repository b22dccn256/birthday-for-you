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

function cardForPlan(plan) {
  let html = read("card.html").replace("/*FONT*/", () => cardFonts());
  if (!plan?.voice)
    html = html.replace(/\/\*VOICE_START\*\/[\s\S]*?\/\*VOICE_END\*\//, "");
  if (!plan?.photos)
    html = html.replace(/\/\*ALBUM_START\*\/[\s\S]*?\/\*ALBUM_END\*\//, "");
  else
    html = html.replace(
      "of card.photos)",
      "of card.photos.slice(0," + plan.photos + "))",
    );
  if (!plan)
    html = html.replace(
      "<main>",
      '<main><small style="position:fixed;right:20px;bottom:18px;z-index:3;background:var(--paper);padding:4px 8px">Bản xem thử</small>',
    );
  return html;
}
// The free hosted card has its own artwork and interaction. Keep legacy
// exports and the custom-order preview independent from the hosted design.
function freeCard(preview = false) {
  const cake = fs.readFileSync(
    path.join(__dirname, "candlelight.webp"),
    "base64",
  );
  return read("candlelight.html")
    .replace("/*STYLES*/", () => cardFonts() + read("candlelight.css"))
    .replace("<!--CAKE-->", () => "data:image/webp;base64," + cake)
    .replace("/*PREVIEW*/", () => String(preview))
    .replace("/*SCENE*/", () => read("candlelight.js"));
}
function storefrontScript(config) {
  const problems = check(config);
  if (problems.length) throw Error(problems.join(" · "));
  const card = cardForPlan();
  return {
    dialog: read("review.html"),
    script: scriptFor("order", { ...config, live: true }, card),
  };
}
function scriptFor(name, data, card) {
  return [
    "const catalog = " + js(data) + ";",
    "const cardShell = " + js(card) + ";",
    read("shared.js"),
    name === "store" ? read("order.js") : "",
    read(name + ".js"),
  ].join("\n");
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
  const fonts = cardFonts();
  const card = read("card.html").replace("/*FONT*/", () => fonts);
  const withMerchant = fs.existsSync(path.join(__dirname, "merchant.html"));
  for (const name of withMerchant ? ["store", "merchant"] : ["store"]) {
    const folder = path.join(root, name === "store" ? "shop" : "merchant");
    const script = scriptFor(name, data, card);
    const html = read(name + ".html")
      .replace("<!--REVIEW-->", () => read("review.html"))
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
function cardFonts() {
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
  return (
    "/*\n" +
    license +
    "\n*/\n" +
    face("@fontsource/be-vietnam-pro/400.css") +
    face("@fontsource/be-vietnam-pro/600.css") +
    face("@fontsource/cormorant-garamond/500-italic.css")
  );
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
module.exports = { check, build, storefrontScript, cardForPlan, freeCard };
