const fs = require("node:fs"),
  path = require("node:path");
function check(ok, field) {
  if (!ok) throw Error("Hồ sơ thiệp không hợp lệ: " + field);
}
function text(v) {
  return typeof v === "string" && v.trim().length > 0;
}
function list(v) {
  return Array.isArray(v) && v.length > 0;
}
function date(v) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v
  );
}
const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function prepare(c, root) {
  check(c.schemaVersion === 1, "schemaVersion");
  check(text(c.id), "id");
  check(text(c.recipient), "recipient");
  check(date(c.date), "date");
  check(typeof c.sender === "string", "sender");
  check(list(c.letter) && c.letter.every(text), "letter");
  check(
    list(c.gifts) &&
      c.gifts.every((g) => Array.isArray(g) && g.length === 2 && g.every(text)),
    "gifts",
  );
  check(["winter", "amber"].includes(c.theme), "theme");
  const theme = require("../src/themes/" + c.theme + ".js");
  const chapters = c.chapters;
  check(
    list(chapters) &&
      chapters[0] === "intro" &&
      chapters.at(-1) === "end" &&
      chapters.includes("letter") &&
      new Set(chapters).size === chapters.length &&
      chapters.every((x) =>
        ["intro", "album", "party", "letter", "present", "end"].includes(x),
      ),
    "chapters",
  );
  check(list(c.memories), "memories");
  const seen = new Set();
  const memories = c.memories.map((m, i) => {
    const field = "memories[" + i + "]";
    check(text(m?.id) && !seen.has(m.id), field + ".id");
    seen.add(m.id);
    check(text(m.alt), field + ".alt");
    check(
      m.caption === undefined || typeof m.caption === "string",
      field + ".caption",
    );
    check(m.date === undefined || date(m.date), field + ".date");
    check(
      m.focus === undefined ||
        (Number.isFinite(m.focus) && m.focus >= 0 && m.focus <= 100),
      field + ".focus",
    );
    const shared = [
      "shared/lake.jpg",
      "shared/lake-portrait.jpg",
      "shared/night.jpg",
      "shared/night-portrait.jpg",
    ].includes(m.file);
    if (!shared)
      check(
        text(m.file) && /^photos\/[^/\\:]+[.](jpg|webp|png)$/i.test(m.file),
        field + ".file",
      );
    const base = shared ? "assets" : root;
    const file = path.join(base, shared ? path.basename(m.file) : m.file);
    check(
      fs.existsSync(file) &&
        fs.realpathSync(file).startsWith(fs.realpathSync(base) + path.sep) &&
        fs.statSync(file).isFile() &&
        fs.statSync(file).size,
      field + ".file " + m.file,
    );
    const type = path
      .extname(file)
      .slice(1)
      .toLowerCase()
      .replace("jpg", "jpeg");
    return {
      alt: m.alt,
      caption: m.caption,
      date: m.date,
      focus: m.focus,
      src: "data:image/" + type + ";base64," + fs.readFileSync(file, "base64"),
    };
  });
  const [year, month, day] = c.date.split("-"),
    short = day + "/" + month;
  const links = (c.links || [])
    .map(([label, url]) => {
      check(text(label) && text(url) && /^https:\/\//i.test(url), "links");
      return (
        '<a href="' +
        escape(url) +
        '" rel="noreferrer" target="_blank">' +
        escape(label) +
        "</a>"
      );
    })
    .join("");
  return {
    recipient: escape(c.recipient),
    sender: escape(c.sender),
    date: [day, month, year].join(" · "),
    short,
    header: day + " / " + month,
    links,
    letter: c.letter
      .map(
        (p) =>
          "<p>" +
          escape(p.replaceAll("{recipient}", () => c.recipient)) +
          "</p>",
      )
      .join(""),
    payload: JSON.stringify({
      recipient: c.recipient,
      short,
      gifts: c.gifts,
      chapters,
      memories,
      theme: c.theme,
      note: theme.note,
      flakes: theme.flakes,
    }).replaceAll("<", "\\u003c"),
  };
}
module.exports = { prepare };
