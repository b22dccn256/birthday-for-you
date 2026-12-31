import { renameDraft } from "../drafts.js";
import { title } from "./projects.js";
import { viewport, interactivePreview } from "./preview.js";
const $ = (s) => document.querySelector(s);

export function projectHeader({ getProject, getCard, state, markNew }) {
  const dialog = $("#rename-dialog"),
    input = $("#project-name"),
    form = dialog.querySelector("form"),
    error = form.querySelector("p");
  function sync() {
    const name = title({
      name: getProject().name,
      recipient: getCard().recipient,
    });
    $("#project-title").textContent = name;
    $("#rename").setAttribute("aria-label", "Đổi tên dự án " + name);
  }
  $("#rename").onclick = () => {
    input.value = $("#project-title").textContent;
    error.textContent = "";
    dialog.showModal();
    input.select();
  };
  form.querySelector("button").onclick = () => dialog.close();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) {
      error.textContent = "Nhập tên dự án.";
      return;
    }
    const project = getProject();
    const submit = form.querySelector(".primary");
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      await state.flush();
      if (getProject() !== project) return;
      if (!project.revision) {
        project.name = name;
        markNew();
        await state.flush();
        if (!project.revision) throw Error("invalid");
      } else {
        await renameDraft(project, name);
        project.name = name;
      }
      sync();
      dialog.close();
    } catch (err) {
      error.textContent =
        err.message === "conflict"
          ? "Dự án đã thay đổi ở tab khác. Hãy sao lưu JSON và mở lại dự án."
          : "Chưa thể lưu tên. Kiểm tra nội dung thiệp và dung lượng trình duyệt.";
    } finally {
      submit.disabled = false;
    }
  };
  const more = $("#more");
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#more summary")) more.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && more.open) {
      more.open = false;
      more.querySelector("summary").focus();
    }
  });
  return sync;
}

export function previewControls({ frame, scene, preview, icons }) {
  const editor = $("#editor"),
    viewer = $("#viewer"),
    expand = $("#expand"),
    timeline = $("#timeline");
  const screen = viewport($("#stage"), frame, viewer);
  const marks = {
    intro: "mail",
    album: "images",
    party: "cake",
    letter: "pen-line",
    present: "gift",
    end: "sparkles",
  };
  let serial = 0,
    light = false,
    previous,
    locked = [];
  function quality(value) {
    light = value;
    $("#light").setAttribute("aria-pressed", String(value));
    $("#light span").textContent = value ? "Nhẹ" : "Tự động";
    $("#light").setAttribute(
      "aria-label",
      "Chất lượng · " + $("#light span").textContent,
    );
  }
  function highlight() {
    for (const b of timeline.children)
      b.setAttribute("aria-pressed", String(b.dataset.chapter === scene.value));
  }
  function chapters() {
    timeline.replaceChildren();
    for (const option of scene.options) {
      const b = document.createElement("button"),
        i = document.createElement("i");
      b.dataset.chapter = option.value;
      i.dataset.lucide = marks[option.value];
      b.append(i, option.textContent);
      b.onclick = () => {
        scene.value = option.value;
        preview();
      };
      timeline.append(b);
    }
    highlight();
    icons();
  }
  function focusMode(on) {
    if (on) {
      previous = document.activeElement;
      locked = Array.from(
        editor.querySelectorAll("header,main>nav,aside"),
      ).filter((node) => !node.inert);
    }
    editor.classList.toggle("focused", on);
    for (const node of locked) node.inert = on;
    expand.setAttribute("aria-pressed", String(on));
    expand.title = on ? "Thu nhỏ" : "Mở rộng";
    expand.setAttribute("aria-label", expand.title);
    screen.fit();
    if (on) expand.focus();
    else previous?.focus();
  }
  function escape() {
    if (!editor.classList.contains("focused")) return false;
    focusMode(false);
    return true;
  }
  $("#show-preview").onclick = () => focusMode(true);
  expand.onclick = () => focusMode(!editor.classList.contains("focused"));
  $("#light").onclick = () => {
    quality(!light);
    preview();
  };
  $("#refresh").onclick = scene.onchange = preview;
  window.addEventListener("message", (e) => {
    const data = e.data;
    if (
      !frame.isConnected ||
      e.source !== frame.contentWindow ||
      data?.studioPreview !== serial
    )
      return;
    if (data.escape) escape();
    if (!Array.from(scene.options).some((o) => o.value === data.step)) return;
    scene.value = data.step;
    quality(data.light === true);
    highlight();
  });
  function show(output, chapter, photo) {
    highlight();
    frame.srcdoc = interactivePreview(output, {
      chapter,
      photo,
      serial: ++serial,
      light,
    });
  }
  return { show, chapters, escape, fit: screen.fit };
}
