import { card } from "../config.js";
const names = {
  intro: "Lời mời",
  album: "Album",
  party: "Bánh kem",
  letter: "Lá thư",
  present: "Mở quà",
  end: card.endTitle ?? "Cực quang",
};
const actions = {
  intro: "Xem lại hành trình",
  album: "Xem album",
  party: "Đến bàn tiệc",
  letter: "Mở thư",
  present: "Còn một món quà",
  end: card.endAction ?? "Ngắm cực quang",
};
export function createChapters(ids, go) {
  const steps = document.querySelector("#steps");
  const next = (id) => ids[(ids.indexOf(id) + 1) % ids.length];
  const previous = (id) => ids[Math.max(0, ids.indexOf(id) - 1)];
  const sections = ids.map((id) => {
    const section = document.getElementById(id);
    const btn = document.createElement("button");
    btn.title = names[id];
    btn.setAttribute("aria-label", names[id]);
    btn.onclick = () => go(id);
    steps.append(btn);
    const action = section.querySelector("[data-to]");
    if (action) {
      const target = next(id);
      if (id !== "intro" && action.dataset.to !== target) {
        const icon = action.querySelector("i,svg");
        action.replaceChildren(actions[target] + " ");
        if (icon) action.append(icon);
      }
      action.dataset.to = target;
      action.onclick = () => go(target);
    }
    return section;
  });
  document.querySelector("#skip").onclick = () => go("letter", true);
  function activate(id) {
    const pos = ids.indexOf(id);
    document.body.dataset.step = id;
    const back = document.querySelector("#back");
    back.disabled = pos === 0;
    back.style.visibility = pos ? "visible" : "hidden";
    back.onclick = () => go(previous(id));
    document.querySelector("#skip").hidden = pos >= ids.indexOf("letter");
    sections.forEach((s, i) => {
      s.hidden = i !== pos;
      steps.children[i].setAttribute("aria-current", String(i === pos));
    });
    return sections[pos];
  }
  return { activate, next };
}
