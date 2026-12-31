import "./scenes/puzzle.js";
import { closeLantern } from "./scenes/lantern.js";
import { createChapters } from "./core/chapters.js";
import { card } from "./config.js";
import { arrival } from "./scenes/arrival.js";
import "./effects/snowfall.js";
import "./scenes/music.js";
import { stopListening } from "./scenes/microphone.js";
import "./scenes/memories.js";
import { init, wish } from "./scenes/cake.js";
import { createExperience } from "./core/experience.js";
import { giftScene, resetGift } from "./scenes/gift.js";
import { finale } from "./effects/finale.js";
import {
  createIcons,
  ArrowRight,
  Snowflake,
  Flower,
  Star,
  Puzzle,
  Wind,
  Flame,
  Mic,
  ImagePlus,
  Grid2X2,
  RotateCcw,
} from "lucide";
createIcons({
  icons: {
    ArrowRight,
    Snowflake,
    Flower,
    Star,
    Puzzle,
    Wind,
    Flame,
    Mic,
    ImagePlus,
    Grid2x2: Grid2X2,
    RotateCcw,
  },
});
const $ = (s) => document.querySelector(s),
  body = document.body;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (/Zalo|FBAN|FBAV|Messenger|; wv\)/i.test(navigator.userAgent)) {
  const tip = $("#browser-tip");
  if (location.protocol === "file:")
    tip.textContent =
      "Nếu ứng dụng không mở được thiệp, hãy tải tệp HTML và mở bằng trình duyệt trên máy.";
  tip.hidden = false;
}
let current = "intro",
  stop,
  transition,
  sealTimer,
  revision = 0;
function sparkle() {
  if (reduced) return;
  for (let i = 0; i < 28; i++) {
    const f = document.createElement("span");
    f.className = "crystal";
    f.textContent = "✧";
    body.append(f);
    const v =
      "translate(" +
      Math.cos(i * 2.4) * 55 * card.tokens.motion.intensity +
      "vw," +
      Math.sin(i * 2.4) * 55 * card.tokens.motion.intensity +
      "vh)";
    f.animate(
      [
        { transform: v + " scale(.3)", opacity: 0 },
        { transform: "none", opacity: 0.95, offset: 0.38 },
        { transform: v + " rotate(180deg)", opacity: 0 },
      ],
      { duration: card.tokens.motion.duration, delay: i * 5 },
    ).onfinish = () => f.remove();
  }
}
document.addEventListener("spark", sparkle);
const chapters = createChapters(card.chapters, go);
let endFrame;
function startEnd() {
  endFrame?.();
  endFrame = finale();
}
function stopEnd() {
  endFrame?.();
  endFrame = null;
}
const experience = createExperience({
  intro: {
    mount() {
      if (card.scenes.intro.renderer === "crystal") arrival();
    },
  },
  party: {
    mount() {
      try {
        Object.assign(this, init());
      } catch {
        body.classList.remove("ready");
      }
    },
  },
  present: giftScene,
  end: {
    enter: startEnd,
    exit: stopEnd,
    pause: stopEnd,
    resume: startEnd,
    dispose: stopEnd,
  },
});
addEventListener("pagehide", (e) => {
  if (!e.persisted) {
    clearTimeout(sealTimer);
    stop?.();
    transition?.cancel();
  }
});
function go(i, direct = false) {
  const seq = ++revision;
  closeLantern();
  stopListening();
  $("#voice")?.pause();
  stop?.();
  clearTimeout(sealTimer);
  transition?.cancel();
  transition = null;
  document.querySelectorAll(".crystal").forEach((el) => {
    el.getAnimations().forEach((animation) => animation.cancel());
    el.remove();
  });
  stop = null;
  const fromCake =
    current === "party" && i === "letter" && wish.started !== null && !direct;
  wish.started = null;
  current = i;
  const night = ["letter", "present", "end"].includes(i);
  body.classList.toggle("night", night);
  body.dataset.extinguished = 0;
  $("#blow").disabled = false;
  if (
    i === "intro" ||
    (i !== "present" &&
      $("#box").classList.contains("opened") &&
      !$("#box").hidden)
  )
    resetGift();
  if (i === "letter") {
    $("#seal").disabled = false;
    $("#seal").hidden = $("#tip").hidden = direct;
    $("#letter article").hidden = !direct;
    $("#seal").classList.remove("lift");
  }

  if (!reduced && seq > 1 && !night) sparkle();
  const el = chapters.activate(i);
  experience.enter(i);
  if (seq > 1) {
    el.tabIndex = -1;
    // Restoring a chapter in Studio must leave focus on the editor control.
    if (window === window.top || document.hasFocus())
      el.focus({ preventScroll: true });
    scrollTo(0, 0);
    if (fromCake && !reduced) {
      transition = el.animate(
        [
          { opacity: 0, transform: "translateY(14px) scale(.955)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 1250, easing: "cubic-bezier(.23,.65,.35,1)" },
      );
    } else if (!reduced)
      transition = el.animate(
        [
          { opacity: 0, filter: "blur(10px)", transform: "scale(.96)" },
          { opacity: 1, filter: "none", transform: "none" },
        ],
        { duration: 700, easing: "ease-out" },
      );
  }
}

$("#seal").onclick = () => {
  const seq = revision;
  $("#seal").disabled = true;
  $("#seal").classList.add("lift");
  sealTimer = setTimeout(
    () => {
      if (seq !== revision) return;
      $("#seal").hidden = $("#tip").hidden = true;
      $("#letter article").hidden = false;
      $("#letter article").tabIndex = -1;
      if (window === window.top || document.hasFocus())
        $("#letter article").focus({ preventScroll: true });
    },
    reduced ? 0 : 810,
  );
};
function smoke(j) {
  const canvas = $("#cake"),
    puff = document.createElement("span");
  const drawn = body.classList.contains("ready");
  const size = $(".stage").clientWidth;
  const x = drawn ? Number(canvas.dataset["x" + j]) : [40, 51, 61][j];
  const y = drawn ? Number(canvas.dataset["y" + j]) : [24, 20, 28][j];
  puff.className = "smoke";
  puff.style.left = x + "%";
  puff.style.top = (size * y) / 100 + "px";
  $(".stage").append(puff);
  const drift = puff.animate(
    [
      { opacity: 0, transform: "translate(-50%, -30%) scale(.25)" },
      {
        opacity: 0.73,
        offset: 0.2,
        transform: "translate(2px,-16px) scale(.7)",
      },
      {
        opacity: 0.36,
        offset: 0.53,
        transform: "translate(-6px,-36px) scale(1.25)",
      },
      { opacity: 0, transform: "translate(15px,-76px) scale(2.3)" },
    ],
    { duration: 1750, easing: "ease-out" },
  );
  drift.onfinish = () => puff.remove();
}
$("#blow").onclick = () => {
  if (current !== "party" || wish.started !== null) return;
  stopListening();
  if (reduced) return go(chapters.next("party"));
  $("#blow").disabled = true;
  wish.started = performance.now();
  body.classList.add("night");
  const timers = wish.out.map((time, j) =>
    setTimeout(() => {
      body.dataset.extinguished = j + 1;
      smoke(j);
    }, time),
  );
  const fade = $("#party").animate([{ opacity: 1 }, { opacity: 0 }], {
    delay: 4100,
    duration: 1550,
    fill: "forwards",
    easing: "ease-in-out",
  });
  fade.onfinish = () => go(chapters.next("party"));
  stop = () => {
    timers.forEach(clearTimeout);
    fade.onfinish = null;
    fade.cancel();
    document.querySelectorAll(".smoke").forEach((el) => el.remove());
  };
};
$("#secret").onclick = () => $("#globe").showModal();
$("#globe button").onclick = () => $("#globe").close();
if (!card.canSave || !document.createElement("canvas").getContext("2d"))
  $("#save").hidden = true;
$("#save").onclick = async () => {
  const pic = $("#orb img");
  await pic.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  c.fillStyle = card.tokens.postcard.background;
  c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = "#dfeefa";
  c.fillRect(54, 54, 972, 972);
  const size = Math.min(pic.naturalWidth, pic.naturalHeight);
  const [x, y] = (pic.style.objectPosition || "50% 50%")
    .split(" ")
    .map((percent) => parseFloat(percent) / 100);
  c.drawImage(
    pic,
    (pic.naturalWidth - size) * x,
    (pic.naturalHeight - size) * y,
    size,
    size,
    54,
    54,
    972,
    972,
  );
  c.fillStyle = card.tokens.postcard.text;
  c.font = 'italic 80px "Times New Roman"';
  c.textAlign = "center";
  c.fillText("Chúc mừng sinh nhật " + card.recipient + "!", 540, 1160, 960);
  c.font = '32px "Be Vietnam Pro"';
  c.fillText(
    card.short.replace("/", "  •  ") +
      "     /     " +
      (card.postcard ?? "Một mùa đông dành cho cậu"),
    540,
    1250,
  );
  const a = document.createElement("a");
  a.download = "Gui-" + card.recipient + ".png";
  a.href = canvas.toDataURL();
  a.click();
};
document.querySelector("#orb").onclick = () => {
  document.querySelector("#next").click();
  if (!reduced)
    document
      .querySelector("#orb")
      .animate(
        [
          { transform: "rotate(10deg)" },
          { transform: "rotate(-9deg)" },
          { transform: "none" },
        ],
        { duration: 480 },
      );
};
go("intro");
