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
function voiceMarkup(voice, asset) {
  if (voice === undefined) return "";
  check(
    text(voice?.file) &&
      /^audio\/[a-z0-9_-]+\.(mp3|wav|m4a)$/i.test(voice.file),
    "voice.file",
  );
  check(text(voice.transcript), "voice.transcript");
  const src = asset(voice.file, "voice.file");
  return (
    '<div class="voice"><audio id="voice" controls preload="none" aria-label="Nghe lời chúc" src="' +
    src +
    '"></audio><details><summary>Đọc lời nhắn thoại</summary>' +
    escape(voice.transcript) +
    "</details></div>"
  );
}
function readProfile(input) {
  check(
    input?.schemaVersion === 1,
    "schemaVersion (Studio hỗ trợ phiên bản 1)",
  );
  // Apply future migrations to the copy only, before validation.
  return structuredClone(input);
}
function prepare(input, asset, { draft = false } = {}) {
  const c = readProfile(input);
  check(c.puzzle === undefined || typeof c.puzzle === "boolean", "puzzle");
  check(
    c.surprise === undefined ||
      (typeof c.surprise === "string" && c.surprise.length <= 240),
    "surprise",
  );
  check(c.lantern === undefined || typeof c.lantern === "boolean", "lantern");
  check(c.closing === undefined || text(c.closing), "closing");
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
  const includeAlbum = draft || chapters.includes("album");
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
    return {
      alt: m.alt,
      caption: m.caption,
      date: m.date,
      focus: m.focus,
      src: includeAlbum ? asset(m.file, field + ".file") : undefined,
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
    closing: escape(c.closing ?? defaultClosing).replace(/\r?\n/g, "<br>"),
    puzzle: !includeAlbum || c.puzzle === false ? "hidden" : "",
    lantern: c.lantern === false ? "hidden" : "",
    voice: voiceMarkup(c.voice, asset),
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
      surprise: (c.surprise ?? defaultSurprise)
        .trim()
        .replaceAll("{recipient}", () => c.recipient),
      gifts: draft || chapters.includes("present") ? c.gifts : [],
      chapters,
      memories: includeAlbum
        ? memories
        : [{ alt: "Hồ băng", src: asset("shared/lake.jpg", "fallback") }],
      theme: c.theme,
      note: theme.note,
      flakes: theme.flakes,
    }).replaceAll("<", "\\u003c"),
  };
}
function fill(template, values) {
  return template.replace(/\{\{([a-z]+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw Error(key);
    return values[key];
  });
}
const defaultClosing =
  "Dù năm sau mình có bận đến đâu,\nvẫn nhớ để dành một tối ngồi kể chuyện nhé.";
const defaultSurprise =
  "{recipient} ơi, nếu có một ngày cậu quên mất mình đáng yêu thế nào, cứ mở lại album này nhé. Tớ giữ bằng chứng rồi đấy!";
module.exports = {
  readProfile,
  prepare,
  fill,
  defaultClosing,
  defaultSurprise,
};
