const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const { face } = require("../../build.cjs");
const { files } = require("../../src/template-engine/registry.cjs");
const { inside } = require("../../src/template-engine/asset-resolver.cjs");
const { base, routes } = require("./routes.cjs");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

function redirect(from, to) {
  const target = "../".repeat(from.split("/").length - 1) + to;
  return `<!doctype html><html lang="vi"><meta charset="utf-8">
    <meta name="robots" content="noindex"><meta name="viewport" content="width=device-width">
    <title>Đang chuyển trang · Birthday For You</title>
    <link rel="canonical" href="${base + to}">
    <script>
      const url = new URL("${target}", location.href);
      url.search = location.search;
      if (!url.hash) url.hash = location.hash;
      location.replace(url.href);
    </script>
    <noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
    <a href="${target}">Mở trang mới</a></html>`;
}

async function home(pages, out) {
  out(
    "covers/birthday.webp",
    fs.readFileSync(path.join(__dirname, "birthday.webp")),
  );
  const covers = new Map();
  const items = [];
  const stamps = {
    winter: "snowflake",
    amber: "sun",
    sakura: "flower-2",
    stars: "orbit",
  };
  for (const [href, { type, theme }] of pages) {
    if (type !== "template") continue;
    const image = theme.backgrounds.dawn;
    if (!covers.has(image)) {
      const name = "covers/" + theme.id + ".webp";
      const thumb = await sharp(files.get(image))
        .resize({ width: 720, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      out(name, thumb);
      covers.set(image, name);
    }
    const title = escape(theme.name);
    items.push(`<article>
      <a href="${href}">
        <div class="cover">
          <img src="${covers.get(image)}" alt="" style="filter:${theme.tokens.filter}">
          <span class="stamp" style="color:${theme.palette[2]};background-color:${theme.palette[1]}">
            <i data-lucide="${stamps[theme.id] || "gift"}"></i>
          </span>
        </div>
        <h3>${title}</h3>
        <span class="path">Xem thiệp <i data-lucide="arrow-up-right"></i></span>
      </a>
      <button class="copy" type="button" aria-label="Sao chép liên kết mẫu ${title}" title="Sao chép liên kết">
        <i data-lucide="copy"></i>
      </button>
    </article>`);
  }
  const js = require("esbuild").buildSync({
    entryPoints: [path.join(__dirname, "library.js")],
    bundle: true,
    write: false,
    minify: true,
    legalComments: "inline",
  }).outputFiles[0].text;
  const licenses = ["be-vietnam-pro", "cormorant-garamond"].map((family) =>
    fs.readFileSync(
      path.join(
        path.dirname(require.resolve("@fontsource/" + family + "/400.css")),
        "LICENSE",
      ),
      "utf8",
    ),
  );
  const css =
    "/*\n" +
    licenses.join("\n") +
    "\n*/\n" +
    face("@fontsource/be-vietnam-pro/400.css") +
    face("@fontsource/be-vietnam-pro/600.css") +
    face("@fontsource/cormorant-garamond/700.css") +
    read("style.css");
  out(
    "index.html",
    read("index.html")
      .replace("/*STYLE*/", () => css)
      .replaceAll("SITE_HOME", base)
      .replace("<!--TEMPLATES-->", () => items.join("\n"))
      .replace("/*SCRIPT*/", () => js.replace(/<\/script/gi, "<\\/script")),
  );
}

async function build(dist) {
  const pages = routes();
  const site = path.join(dist, "pages");
  function out(name, data) {
    const file = path.join(site, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
  }
  // Always start with an empty publication directory, including after a card is removed.
  if (fs.existsSync(site)) {
    if (!fs.existsSync(path.join(site, ".generated")))
      throw Error("Thư mục không thuộc pages:build");
    fs.rmSync(site, { recursive: true });
  }
  out(".generated", "pages:build");
  for (const [route, page] of pages) {
    const dest = route + "index.html";
    if (page.to) out(dest, redirect(route, page.to));
    else if (page.type === "home") await home(pages, out);
    else {
      const source = inside(dist, page.source);
      if (page.type === "studio" || page.type === "compat") {
        const html = fs
          .readFileSync(source, "utf8")
          .replace(
            '<a class="wordmark">',
            '<a class="wordmark" href="../" title="Về Birthday For You">',
          );
        out(dest, html);
      } else out(dest, fs.readFileSync(source));
    }
  }
  out("404.html", read("404.html").replace("SITE_HOME", base));
  console.log("Birthday For You ·", pages.size, "đường dẫn ·", site);
}
if (require.main === module)
  build("dist").catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
module.exports = { build };
