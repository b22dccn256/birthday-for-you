const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");
const { prepare } = require("../tools/card.cjs");
const spring = require("../cards/sakura/card.json");
const winter = require("../cards/demo/card.json");
const dir = "test-results/sakura/";
fs.mkdirSync(dir, { recursive: true });
const read = (file) => fs.readFileSync(file, "utf8");
const standalone = read("dist/sakura/index.html");
const demo = read("dist/demo/index.html");
const bytes = (file) => fs.readFileSync("assets/" + file, "base64");
for (const name of [
  "snow.png",
  "mittens.png",
  "jewel.png",
  ...winter.memories.map((m) => m.file.slice(7)),
]) {
  assert(!standalone.includes(bytes(name)), "Unexpected winter asset " + name);
}
for (const { file } of spring.memories) {
  assert(
    standalone.includes(bytes(file.slice(7))) &&
      !demo.includes(bytes(file.slice(7))),
    file,
  );
}
const short = prepare(
  { ...spring, chapters: ["intro", "letter", "end"] },
  "cards/sakura",
);
const { memories, gifts } = JSON.parse(short.payload);
assert.equal(gifts.length, 0);
assert.equal(memories.length, 1);
assert(memories[0].src.endsWith(bytes("sakura-day.jpg")));

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    const p = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 1366, height: 850 },
    });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const click = (s) => p.locator(s).click();
    async function save(selector, file) {
      const event = p.waitForEvent("download");
      await click(selector);
      await (await event).saveAs(dir + file);
    }
    await p.goto(pathToFileURL("dist/studio-demo/index.html").href + "#editor");
    const recipient = p.locator("#panel input").first();
    await recipient.fill("Mai");
    await click('[data-tab="letter"]');
    await p.locator("#panel textarea").first().fill("Hẹn Mai mùa hoa tới.");
    await click('[data-tab="album"]');
    await p
      .locator("#panel input[type=file]")
      .setInputFiles("assets/jewel.png");
    await p.locator(".item").nth(winter.memories.length).waitFor();
    await click('[data-tab="card"]');
    await save("#save", "before.json");
    const before = JSON.parse(read(dir + "before.json"));
    const uploaded = before.memories.find((m) => !m.file.startsWith("shared/"));
    assert(uploaded);
    for (const id of ["sakura", "amber", "sakura"]) {
      await click('[data-theme="' + id + '"][data-version="1"]');
      await click("#apply-template");
      await save("#save", "edited.json");
      const edited = JSON.parse(read(dir + "edited.json"));
      assert.equal(edited.theme, id);
      assert.equal(edited.recipient, "Mai");
      assert.deepEqual(edited.letter, ["Hẹn Mai mùa hoa tới."]);
      assert.deepEqual(
        edited.memories.find((m) => m.id === uploaded.id),
        uploaded,
      );
      assert(edited.assets[uploaded.file] === before.assets[uploaded.file]);
      const sample = id === "sakura" ? spring : winter;
      for (const m of sample.memories)
        assert.equal(
          edited.memories.find((item) => item.id === m.id).file,
          m.file,
        );
    }
    await click("#template-sample");
    await p.waitForFunction(
      () => document.querySelector("#panel input").value === "An",
    );
    await save("#save", "Sakura-Memories.json");
    const { assets, ...card } = JSON.parse(read(dir + "Sakura-Memories.json"));
    assert.deepEqual(card, spring);
    assert.deepEqual(
      Object.keys(assets).sort(),
      spring.memories.map((m) => m.file).sort(),
    );
    await click("#reset");
    await p.locator("#file").setInputFiles(dir + "Sakura-Memories.json");
    await p.waitForSelector('[data-theme="sakura"].active');
    await click("#export");
    await p.uncheck("#optimize");
    await save("#confirm-export", "Sakura-Memories.html");
    assert(
      read(dir + "Sakura-Memories.html") === standalone,
      "Studio export differs from CLI",
    );
    console.log(
      "Sakura stock assets, edited text, uploaded image and Studio export OK",
    );
    for (const [width, height] of [
      [360, 740],
      [1366, 768],
    ]) {
      await p.setViewportSize({ width, height });
      await p.goto(pathToFileURL(dir + "Sakura-Memories.html").href);
      await p.evaluate(() => document.fonts.ready);
      const step = async (id) => {
        await p.waitForSelector('body[data-step="' + id + '"]');
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          id + " overflow at " + width,
        );
      };
      await step("intro");
      await p.screenshot({ path: dir + "intro-" + width + ".png" });
      await click("#intro button");
      await step("album");
      await click("#play-puzzle");
      assert(
        await p.evaluate(() => {
          const position =
            document.querySelector("#orb img").style.objectPosition;
          const tiles = [...document.querySelectorAll("#puzzle-board img")];
          return (
            position.startsWith("0%") &&
            tiles.length === 9 &&
            tiles.every((tile) => tile.style.objectPosition === position)
          );
        }),
      );
      await p.keyboard.press("Escape");
      await click("#secret");
      for (let i = 0; i < 3; i++) await click("#orb");
      assert.equal(
        await p.textContent("#hidden-note"),
        spring.surprise.replace("{recipient}", spring.recipient),
      );
      await save("#save", "postcard.png");
      assert.equal(
        fs.readFileSync(dir + "postcard.png").toString("ascii", 1, 4),
        "PNG",
      );
      await p.keyboard.press("Escape");
      await click("#go");
      await step("party");
      await click("#blow");
      await step("letter");
      await click("#seal");
      await click("#letter article button");
      await step("present");
      await click("#box");
      await p.waitForSelector("#ticket");
      const gift = await p.textContent("#ticket h2");
      assert(spring.gifts.some(([title]) => title === gift));
      await click("#present [data-to]");
      await step("end");
      await p.waitForSelector("#make-wish");
      console.log("Sakura offline journey OK", width, height);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
