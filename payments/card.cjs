// Only data crosses the checkout boundary. The server owns all templates and markup.
const { prepare, fill } = require("../tools/profile.cjs");
const {
  resolveTheme,
  applyTheme,
  sharedPhotos,
  themes,
} = require("../src/themes/registry.cjs");
const build = require("../build.cjs");
const { freeCard } = require("../shop/build.cjs");
const catalog = require("../shop/catalog.json");
const sharp = require("sharp");
const { failure } = require("./common.cjs");
const allowed = themes
  .filter((t) => t.credits.commercialRights === "approved")
  .map((t) => t.id + "@" + t.version);
function validate(ok, message = "Nội dung thiệp chưa hợp lệ.") {
  if (!ok) throw failure(400, message);
}
function simple(input) {
  const { name, signature = "", words, color } = input;
  for (const [str, max] of [
    [name, 80],
    [signature, 80],
    [words, 1600],
  ])
    validate(typeof str === "string" && str.length <= max);
  validate(
    name.trim() && words.trim() && catalog.colors.some((c) => c.id === color),
    "Hãy chọn màu, điền người nhận và lời chúc.",
  );
  return { name, signature, words, color };
}
function inline(file, data) {
  const mime = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    m4a: "audio/mp4",
  }[file.split(".").pop().toLowerCase()];
  const prefix = "data:" + mime + ";base64,";
  validate(
    mime &&
      typeof data === "string" &&
      data.startsWith(prefix) &&
      /^[a-zA-Z0-9+/]+={0,2}$/.test(data.slice(prefix.length)),
    "Tệp đính kèm không hợp lệ.",
  );
  const bytes = Buffer.from(data.slice(prefix.length), "base64");
  if (mime.startsWith("image/")) {
    const header = bytes.subarray(0, 12).toString("hex");
    validate(
      mime === "image/jpeg"
        ? header.startsWith("ffd8ff")
        : mime === "image/png"
          ? header.startsWith("89504e470d0a1a0a")
          : /^52494646.{8}57454250/.test(header),
      "Định dạng ảnh không khớp với tệp.",
    );
  }
  return bytes;
}
async function normalize(input, plan, live) {
  validate(input && typeof input === "object");
  if (plan.id === "FREE") return simple(input);
  const { card, assets } = input;
  validate(
    card &&
      assets &&
      typeof assets === "object" &&
      JSON.stringify(card).length <= 64000,
  );
  let theme;
  try {
    theme = resolveTheme(card.theme, card.themeVersion);
  } catch {
    throw failure(400, "Không tìm thấy mẫu.");
  }
  if (live && !allowed.includes(theme.id + "@" + theme.version))
    throw failure(
      403,
      "Mẫu này chỉ cho xem thử trong lúc chờ duyệt quyền thương mại.",
    );
  validate(
    Array.isArray(card.memories) && card.memories.length <= plan.photos,
    "Gói này cho phép tối đa " + plan.photos + " ảnh.",
  );
  validate(!card.voice || plan.voice, "Chọn Trọn vẹn để gửi lời nhắn thoại.");
  validate(
    !card.links?.length,
    "Hãy bỏ liên kết ngoài trước khi phát hành để bảo vệ người nhận.",
  );
  validate(
    Array.isArray(card.chapters) &&
      card.chapters.length <= theme.chapters.length &&
      card.recipient?.length <= 100 &&
      card.gifts?.length <= 30 &&
      card.letter?.length <= 100,
  );
  const needed = new Set();
  try {
    prepare(card, (file) => {
      if (!sharedPhotos.has(file)) needed.add(file);
      else if (
        live &&
        ![...Object.values(theme.backgrounds), ...theme.stock].includes(file)
      )
        throw Error();
      return "";
    });
  } catch {
    throw failure(
      400,
      "Kiểm tra lại nội dung và ảnh của mẫu trước khi phát hành.",
    );
  }
  const used = {};
  for (const file of needed) {
    const bytes = inline(file, assets[file]);
    if (file.startsWith("audio/")) {
      const magic = bytes.toString("ascii", 0, 4);
      validate(
        bytes.length <= 5000000 &&
          (magic === "RIFF" ||
            bytes.toString("ascii", 4, 8) === "ftyp" ||
            magic.startsWith("ID3") ||
            (bytes[0] === 255 && (bytes[1] & 224) === 224)),
        "Lời thoại phải là MP3, WAV hoặc M4A tối đa 5 MB.",
      );
      used[file] = assets[file];
    } else {
      try {
        const data = await sharp(bytes, { limitInputPixels: 32000000 })
          .rotate()
          .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
        used[file] = "data:image/webp;base64," + data.toString("base64");
      } catch {
        throw failure(400, "Ảnh không đọc được hoặc lớn hơn 32 megapixel.");
      }
    }
  }
  return { card, assets: used };
}
let cake, shell, decor, online;
const { url } = require("./artwork.cjs");
function render(input, onlineView = false) {
  if (!input.card) {
    cake ??= freeCard();
    const color = catalog.colors.find((c) => c.id === input.color);
    return cake.replace("/*CARD*/", () =>
      JSON.stringify({ ...input, color }).replaceAll("<", "\\u003c"),
    );
  }
  const { card, assets } = input;
  shell ??= build.shell();
  const image = onlineView ? url : build.background;
  const design = onlineView
    ? (online ??= build.decorations(url))
    : (decor ??= build.decorations());
  const theme = resolveTheme(card.theme, card.themeVersion);
  const template = applyTheme(shell, theme, image, design, card.chapters);
  const values = prepare(card, (file) =>
    sharedPhotos.has(file) ? image(file) : assets[file],
  );
  return fill(template, values);
}
module.exports = { normalize, render, allowed };
