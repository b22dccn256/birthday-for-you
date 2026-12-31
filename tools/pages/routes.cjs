const { themes } = require("../../src/template-engine/registry.cjs");

const [owner, repo] = (
  process.env.GITHUB_REPOSITORY || "b22dccn256/birthday-for-you"
).split("/");
const base = `https://${owner.toLowerCase()}.github.io/${repo}/`;

// Only these finished HTML exports may be published. Never scan dist/ for cards.
const cards = [{ slug: "tran", aliases: ["tran/"] }];
const legacyTemplates = { "demo/": "amber", "sakura/": "sakura" };
const slugs = new Map([
  ["sakura", "sakura-memories"],
  ["stars", "a-thousand-stars"],
  ["amber", "nang-am"],
  ["winter", "ho-bang"],
]);

function routes(
  catalog = themes,
  published = cards,
  storefront = false,
  payments = false,
) {
  const pages = new Map();
  function add(path, page) {
    if (pages.has(path)) throw Error("Trùng đường dẫn /" + path);
    if (!/^([a-z0-9-]+\/)*$/.test(path))
      throw Error("Đường dẫn không hợp lệ /" + path);
    pages.set(path, page);
  }
  add("", { type: "home" });
  add("collections/", { type: "collections" });
  if (storefront) {
    add("shop/", { type: "shop" });
    add("custom-order/", { type: "order" });
    if (payments) {
      add("checkout/", { type: "checkout" });
      add("payment/", { type: "payment" });
      add("my-templates/", { type: "owned" });
    }
  }
  add("cards/", { to: "#cards" });
  for (const { slug, aliases } of storefront ? [] : published) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
      throw Error("Mã thiệp không hợp lệ");
    const path = "cards/" + slug + "/";
    add(path, { type: "card", source: slug + "/index.html" });
    for (const alias of aliases) add(alias, { to: path });
  }

  add("templates/", { to: "#templates" });
  // Keep versioned URLs pinned when a newer edition becomes the default.
  const current = new Map();
  for (const theme of catalog) {
    if (theme.access !== "free" || theme.status === "archived") continue;
    if (!current.has(theme.id) || theme.version > current.get(theme.id).version)
      current.set(theme.id, theme);
  }
  for (const theme of catalog) {
    if (theme.access !== "free") continue;
    const path = "templates/" + theme.id + "/";
    const version = path + "v" + theme.version + "/";
    const source = version + "index.html";
    if (current.get(theme.id) === theme) {
      add(path, { type: "template", source, theme });
      add("products/" + (slugs.get(theme.id) || theme.id) + "/", {
        type: "product",
        theme,
        demo: path,
      });
      add(version, { to: path });
    } else add(version, { type: "version", source });
  }
  for (const [alias, id] of Object.entries(legacyTemplates)) {
    const path = "templates/" + id + "/";
    if (!pages.has(path)) throw Error("Thiếu mẫu cho /" + alias);
    add(alias, { to: path });
  }
  // Drafts and preferences are keyed by location.pathname. Keep both stores reachable.
  add("studio/", { type: "studio", source: "studio-demo/index.html" });
  add("studio-demo/", { type: "compat", source: "studio-demo/index.html" });
  return pages;
}

if (require.main === module) {
  const pages = routes();
  for (const [path, page] of pages) {
    if (page.to || page.type === "compat") continue;
    const aliases = [...pages]
      .filter(([, p]) => p.to === path)
      .map(([a]) => "/" + a);
    console.log(base + path, aliases.length ? "← " + aliases.join(", ") : "");
  }
  console.log(base + "studio/#editor");
  console.log("Studio cũ (bản nháp riêng)", base + "studio-demo/");
}
module.exports = { base, routes };
