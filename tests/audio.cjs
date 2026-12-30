const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright-core");
const { render } = require("../build.cjs");
const { prepare } = require("../tools/card.cjs");
const base = require("../cards/demo/card.json");
const dir = "test-results/audio";
fs.mkdirSync(dir + "/audio", { recursive: true });
const wav = Buffer.alloc(32044, 128);
wav.write("RIFF");
wav.writeUInt32LE(wav.length - 8, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24);
wav.writeUInt32LE(8000, 28);
wav.writeUInt16LE(1, 32);
wav.writeUInt16LE(8, 34);
wav.write("data", 36);
wav.writeUInt32LE(wav.length - 44, 40);
fs.writeFileSync(dir + "/audio/test.wav", wav);
const voice = { file: "audio/test.wav", transcript: "Lời chúc <thử>" };
assert.throws(
  () =>
    prepare({ ...base, voice: { ...voice, file: "audio/../test.wav" } }, dir),
  /voice.file/,
);
assert.throws(
  () => prepare({ ...base, voice: { ...voice, transcript: "" } }, dir),
  /transcript/,
);
fs.writeFileSync(dir + "/index.html", render({ ...base, voice }, dir));
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width: 360, height: 740 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(10000);
    await p.addInitScript(() => {
      const Native = window.AudioContext;
      window.level = 0.05;
      window.requests = 0;
      window.stopped = 0;
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: async () => {
            window.requests++;
            if (window.deny) throw Error("denied");
            if (window.delay)
              await new Promise((resolve) => (window.allow = resolve));
            const track = {
              stop() {
                window.stopped++;
              },
            };
            return { getTracks: () => [track] };
          },
        },
      });
      window.AudioContext = class extends Native {
        createMediaStreamSource() {
          return { connect() {} };
        }
        createAnalyser() {
          return { getFloatTimeDomainData: (buf) => buf.fill(window.level) };
        }
      };
    });
    await p.goto(require("node:url").pathToFileURL(dir + "/index.html").href);
    const click = (s) => p.locator(s).click();
    await click("#intro button");
    await click("#go");
    await p.screenshot({ path: dir + "/cake.png" });
    assert.equal(await p.evaluate(() => window.requests), 0);
    await p.evaluate(() => (window.deny = true));
    await click("#mic");
    await p.waitForSelector('#mic[aria-pressed="false"]');
    assert(await p.isVisible("#party"));
    await p.evaluate(() => {
      window.deny = false;
      window.delay = true;
    });
    await click("#mic");
    await click("#back");
    await p.evaluate(() => window.allow());
    await p.waitForFunction(() => window.stopped === 1);
    await click("#go");
    await p.evaluate(() => (window.delay = false));
    await click("#mic");
    await p.waitForFunction(() =>
      document.querySelector("#mic-status").textContent.startsWith("Thổi nhẹ"),
    );
    await p.waitForTimeout(400);
    assert(await p.isVisible("#party"));
    await p.evaluate(() => (window.level = 0.3));
    await p.waitForSelector("#seal");
    assert.equal(await p.evaluate(() => window.stopped), 2);
    await click("#seal");
    assert.equal(
      await p.locator(".voice details").textContent(),
      "Đọc lời nhắn thoạiLời chúc <thử>",
    );
    await click("#music");
    await p.waitForSelector('#music[aria-pressed="true"]');
    await p.evaluate(() => document.querySelector("#voice").play());
    await p.waitForSelector('#music[aria-pressed="false"]');
    assert(await p.evaluate(() => !document.querySelector("#voice").paused));
    await click("#letter article button");
    assert(await p.evaluate(() => document.querySelector("#voice").paused));
    await click('#steps button[aria-label="Bánh kem"]');
    await click("#mic");
    await click("#mic");
    await p.waitForFunction(() => window.stopped === 3);
    await click("#mic");
    await click("#blow");
    await p.waitForFunction(() => window.stopped === 4);
    await p.waitForSelector("#seal");
    await click('#steps button[aria-label="Bánh kem"]');
    await p.evaluate(() => {
      const later = window.setTimeout;
      window.setTimeout = (fn, ms, ...args) =>
        later(fn, ms === 20000 ? 250 : ms, ...args);
    });
    await click("#mic");
    await p.waitForFunction(() => window.stopped === 5);
    await click("#mic");
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
    });
    await p.waitForFunction(() => window.stopped === 6);
    await click("#music");
    await p.waitForSelector('#music[aria-pressed="true"]');
    await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    await p.waitForSelector('#music[aria-pressed="false"]');
    assert(await p.isVisible("#party"));
    assert.equal(await p.locator("#mic").getAttribute("aria-pressed"), "false");
    assert.deepEqual(errors, []);
    console.log(
      "Microphone denial, late permission, noise, blow, cleanup and WAV playback passed",
    );
  } finally {
    await browser.close();
  }
})();
