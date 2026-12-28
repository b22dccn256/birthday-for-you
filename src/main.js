import { arrival } from "./scenes/arrival.js";
import "./effects/snowfall.js";
import "./scenes/music.js";
import "./scenes/memories.js";
import { init, wish } from "./scenes/cake.js";
import { resetGift } from "./scenes/gift.js";
import { finale } from "./effects/finale.js";
import {
  createIcons,
  ArrowRight,
  Snowflake,
  Wind,
  ImagePlus,
  Grid2X2,
  RotateCcw,
} from "lucide";
createIcons({
  icons: { ArrowRight, Snowflake, Wind, ImagePlus, Grid2X2, RotateCcw },
});
const $ = (s) => document.querySelector(s),
  body = document.body,
  scenes = [...document.querySelectorAll("main>section")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = 0,
  once = false,
  stop,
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
      Math.cos(i * 2.4) * 55 +
      "vw," +
      Math.sin(i * 2.4) * 55 +
      "vh)";
    f.animate(
      [
        { transform: v + " scale(.3)", opacity: 0 },
        { transform: "none", opacity: 0.95, offset: 0.38 },
        { transform: v + " rotate(180deg)", opacity: 0 },
      ],
      { duration: 880, delay: i * 5 },
    ).finished.then(() => f.remove());
  }
}
document.addEventListener("spark", sparkle);
const names = ["Lời mời", "Album", "Bánh kem", "Lá thư", "Mở quà", "Cực quang"];
names.forEach((name, i) => {
  const btn = document.createElement("button");
  btn.title = name;
  btn.setAttribute("aria-label", name);
  btn.onclick = () => go(i);
  $("#steps").append(btn);
});
function go(i, direct = false) {
  const seq = ++revision;
  stop?.();
  stop = null;
  const fromCake = current === 2 && i === 3 && wish.started !== null && !direct;
  wish.started = null;
  current = i;
  body.dataset.step = i;
  body.classList.toggle("night", i >= 3);
  body.dataset.extinguished = 0;
  $("#blow").disabled = false;
  $("#back").disabled = i === 0;
  $("#back").style.visibility = i ? "visible" : "hidden";
  $("#skip").hidden = i >= 3;
  if (
    i === 0 ||
    (i !== 4 && $("#box").classList.contains("opened") && !$("#box").hidden)
  )
    resetGift();
  if (i === 3) {
    $("#seal").hidden = $("#tip").hidden = direct;
    $("#letter article").hidden = !direct;
    $("#seal").classList.remove("lift");
  }
  if (i === 2 && !once) {
    once = true;
    try {
      if (document.createElement("canvas").getContext("webgl2")) init();
    } catch {
      body.classList.remove("ready");
    }
  }
  if (i === 5) stop = finale();
  if (!reduced && seq > 1 && i < 3) sparkle();
  scenes.forEach((section, j) => {
    section.hidden = i !== j;
    $("#steps").children[j].setAttribute("aria-current", String(i === j));
  });
  if (seq > 1) {
    const el = scenes[i];
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    scrollTo(0, 0);
    if (fromCake && !reduced) {
      el.animate(
        [
          { opacity: 0, transform: "translateY(14px) scale(.955)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 1250, easing: "cubic-bezier(.23,.65,.35,1)" },
      );
    } else if (!reduced)
      el.animate(
        [
          { opacity: 0, filter: "blur(10px)", transform: "scale(.96)" },
          { opacity: 1, filter: "none", transform: "none" },
        ],
        { duration: 700, easing: "ease-out" },
      );
  }
}
document
  .querySelectorAll("[data-to]")
  .forEach((btn) => (btn.onclick = () => go(+btn.dataset.to)));
$("#back").onclick = () => go(current - 1);
$("#skip").onclick = () => go(3, true);
$("#seal").onclick = () => {
  const seq = revision;
  $("#seal").classList.add("lift");
  setTimeout(
    () => {
      if (seq !== revision) return;
      $("#seal").hidden = $("#tip").hidden = true;
      $("#letter article").hidden = false;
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
  if (current !== 2 || wish.started !== null) return;
  if (reduced) return go(3);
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
  fade.onfinish = () => go(3);
  stop = () => {
    timers.forEach(clearTimeout);
    fade.onfinish = null;
    fade.cancel();
    document.querySelectorAll(".smoke").forEach((el) => el.remove());
  };
};
$("#secret").onclick = () => $("#globe").showModal();
$("#globe button").onclick = () => $("#globe").close();
$("#save").onclick = async () => {
  const pic = $("#orb img");
  await pic.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  c.fillStyle = "#f8fcff";
  c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = "#dfeefa";
  c.fillRect(54, 54, 972, 972);
  const size = Math.min(pic.naturalWidth, pic.naturalHeight);
  c.drawImage(
    pic,
    (pic.naturalWidth - size) / 2,
    (pic.naturalHeight - size) / 2,
    size,
    size,
    54,
    54,
    972,
    972,
  );
  c.fillStyle = "#173658";
  c.font = 'italic 80px "Times New Roman"';
  c.textAlign = "center";
  c.fillText("Chúc mừng sinh nhật Trần!", 540, 1160, 960);
  c.font = '32px "Be Vietnam Pro"';
  c.fillText("09  •  02     /     Một mùa đông dành cho cậu", 540, 1250);
  const a = document.createElement("a");
  a.download = "Gui-Tran.png";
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
go(0);
arrival();
