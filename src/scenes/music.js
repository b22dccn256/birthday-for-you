import { card } from "../config.js";
let audio;
const button = document.querySelector("#music");
if (!window.AudioContext) button.hidden = true;
button.onclick = async function () {
  if (!audio) {
    try {
      audio = new AudioContext();
    } catch {
      this.disabled = true;
      this.textContent = "Không có âm thanh";
      return;
    }
    const notes = [
      0,
      0,
      2,
      0,
      5,
      4,
      null,
      0,
      0,
      2,
      0,
      7,
      5,
      null,
      0,
      0,
      12,
      9,
      5,
      4,
      2,
      10,
      10,
      9,
      5,
      7,
      5,
      null,
    ];
    function play() {
      let at = audio.currentTime + 0.1;
      notes.forEach((n, i) => {
        const len = [0, 7, 14, 21].includes(i)
          ? 0.36
          : [1, 8, 15, 22].includes(i)
            ? 0.12
            : [5, 12, 20, 26].includes(i)
              ? 0.96
              : 0.48;
        if (n !== null) {
          const o = audio.createOscillator(),
            g = audio.createGain();
          o.frequency.value = card.note * 2 ** (n / 12);
          o.connect(g).connect(audio.destination);
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(0.095, at + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, at + 1.15);
          o.start(at);
          o.stop(at + 1.2);
          if (i === 26) o.onended = play;
        }
        at += len;
      });
    }
    play();
    await audio.resume();
  } else if (audio.state === "running") await audio.suspend();
  else await audio.resume();
  const on = audio.state === "running";
  this.textContent = on ? "♫  Tắt nhạc" : "♫  Bật nhạc";
  this.setAttribute("aria-pressed", on);
};

const voice = document.querySelector("#voice");
voice?.addEventListener("play", () => {
  if (audio?.state === "running") button.onclick();
});
button.addEventListener("click", () => voice?.pause());

// Do not restart playback without a new user action after leaving the card.
function pauseMedia() {
  voice?.pause();
  if (audio?.state === "running") {
    button.setAttribute("aria-pressed", "false");
    button.textContent = "♫  Bật nhạc";
    audio.suspend().catch(() => {});
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseMedia();
});
window.addEventListener("pagehide", (e) => {
  pauseMedia();
  if (!e.persisted && audio?.state !== "closed")
    audio?.close?.().catch(() => {});
});
