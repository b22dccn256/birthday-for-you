import { arrival } from "./scenes/arrival.js";
import "./effects/snowfall.js";
import "./scenes/music.js";
import "./scenes/memories.js";
import { init } from "./scenes/cake.js";
import { resetGift } from "./scenes/gift.js";
import { finale } from "./effects/finale.js";
import {
  createIcons,
  ArrowRight,
  Snowflake,
  Wind,
  ImagePlus,
  RotateCcw,
} from "lucide";
createIcons({ icons: { ArrowRight, Snowflake, Wind, ImagePlus, RotateCcw } });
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
    if (!reduced)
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
$("#blow").onclick = () => {
  const seq = revision;
  $("#blow").disabled = true;
  body.classList.add("night");
  for (let j = 0; j < 3; j++)
    setTimeout(
      () => {
        if (revision !== seq) return;
        body.dataset.extinguished = j + 1;
        if (reduced) return;
        const puff = document.createElement("span");
        puff.className = "smoke";
        puff.style.left = ($("#cake").dataset["x" + j] || 40 + j * 10) + "%";
        puff.style.top = ($("#cake").dataset["y" + j] || [26, 21, 29][j]) + "%";
        $(".stage").append(puff);
        puff
          .animate(
            [
              { opacity: 0.85 },
              { opacity: 0, transform: "translate(12px,-70px) scale(3)" },
            ],
            { duration: 1050 },
          )
          .finished.then(() => puff.remove());
      },
      reduced ? 0 : 330 + j * 380,
    );
  setTimeout(
    () => {
      if (revision === seq) go(3);
    },
    reduced ? 0 : 2150,
  );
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
