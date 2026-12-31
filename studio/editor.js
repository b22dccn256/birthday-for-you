import { projectHeader, previewControls } from "./core/controls.js";
import { bottomSheet, reorderPhoto } from "./components/bottom-sheet.js";
import { quickCreate, sampleCheck } from "./pages/quick-create.js";
import {
  prepare,
  fill,
  defaultClosing,
  defaultSurprise,
  readProfile,
} from "../tools/profile.cjs";
import {
  createIcons,
  ArrowLeft,
  Pencil,
  Type,
  AudioLines,
  ChevronUp,
  ChevronDown,
  Maximize2,
  Minimize2,
  Feather,
  Cake,
  PenLine,
  Sparkles,
  Undo2,
  Redo2,
  House,
  Folder,
  LayoutGrid,
  Heart,
  Trash2,
  Settings,
  CircleHelp,
  Search,
  Plus,
  X,
  Ellipsis,
  ArrowRight,
  Play,
  FolderOpen,
  Save,
  Download,
  SlidersHorizontal,
  Images,
  Mail,
  Gift,
  ListOrdered,
  RotateCcw,
  Smartphone,
  Monitor,
  RefreshCw,
} from "lucide";
import { createEditorState } from "./core/editor-state.js";
import { mountDashboard } from "./pages/dashboard.js";
import { downloadFile, searchable, trash } from "./core/projects.js";
import { listDrafts, openDraft } from "./drafts.js";
import { checkPhoto } from "./media.js";
import seed from "./seed.cjs";
import { stageSwitch } from "./template-switch.cjs";
import { themes, resolveTheme, applyTheme } from "../src/themes/registry.cjs";
const icons = () =>
  createIcons({
    icons: {
      ArrowLeft,
      Pencil,
      Type,
      AudioLines,
      ChevronUp,
      ChevronDown,
      Maximize2,
      Minimize2,
      Feather,
      Cake,
      PenLine,
      Sparkles,
      Undo2,
      Redo2,
      House,
      Folder,
      LayoutGrid,
      Heart,
      Trash2,
      Settings,
      CircleHelp,
      Search,
      Plus,
      X,
      Ellipsis,
      ArrowRight,
      Play,
      FolderOpen,
      Save,
      Download,
      SlidersHorizontal,
      Images,
      Mail,
      Gift,
      ListOrdered,
      RotateCcw,
      Smartphone,
      Monitor,
      RefreshCw,
    },
  });
icons();
const $ = (s) => document.querySelector(s);
let pending, undoSwitch;
const activeTheme = (c = card) => resolveTheme(c.theme, c.themeVersion);
const names = {
  intro: "Lời mời",
  album: "Album",
  party: "Bánh kem",
  letter: "Lá thư",
  present: "Mở quà",
  end: "Cực quang",
};
const panel = $("#panel"),
  frame = $("iframe"),
  scene = $("#scene");
let card,
  assets,
  tab = "card",
  timer,
  dirty = false;
const el = (tag, parent, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
};
function message(text, error = false) {
  $("#info").classList.toggle("error", error);
  $("#info").textContent = text;
}
function fail(e) {
  const labels = {
    recipient: "Nhập tên người nhận.",
    date: "Nhập ngày sinh hợp lệ theo DD/MM/YYYY.",
    letter: "Thư cần ít nhất một đoạn văn.",
    gifts: "Điền tên và nội dung cho từng phiếu quà.",
    links: "Nhập tên và đường dẫn bắt đầu bằng https://.",
    "voice.transcript": "Điền bản chữ của lời nhắn thoại.",
  };
  message(labels[e.message.split(": ").at(-1)] || e.message, true);
}
function collect(c, files, draft = true) {
  const used = {};
  const values = prepare(
    c,
    (name, field) => {
      const src =
        field === "fallback"
          ? background(name)
          : (files[name] ??
            (name.startsWith("shared/") ? background(name) : undefined));
      const type = {
        jpg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
        mp3: "audio/mpeg",
        wav: "audio/wav",
        m4a: "audio/mp4",
      }[name.split(".").at(-1).toLowerCase()];
      if (
        typeof src !== "string" ||
        !src.startsWith("data:" + type + ";base64,") ||
        !/^[a-zA-Z0-9+/]+={0,2}$/.test(src.slice(src.indexOf(",") + 1))
      )
        throw Error("Thiếu hoặc sai tệp " + field + " · " + name);
      return (used[name] = src);
    },
    { draft },
  );
  return { values, used };
}
const background = (name) => seed.images[name] ?? seed.assets[name];
const thumbnail = (name) => seed.covers[name] ?? background(name);
function template(c = card) {
  return applyTheme(
    seed.shell,
    activeTheme(c),
    background,
    seed.decor,
    c.chapters,
  );
}
function html(c, files) {
  return fill(template(c), collect(c, files, false).values);
}
const viewer = previewControls({ frame, scene, preview, icons });
const sheet = bottomSheet();
const quick = quickCreate({
  panel,
  el,
  button,
  getCard: () => card,
  theme: activeTheme,
  changed,
  open: openTab,
  redraw(id) {
    scenes(id);
    redraw();
  },
  validate() {
    try {
      collect(card, assets);
      return true;
    } catch (error) {
      fail(error);
      return false;
    }
  },
  exportCard: reviewExport,
  save: () => download(true),
});
function preview() {
  clearTimeout(timer);
  try {
    const source = pending?.card ?? card;
    const output = html(source, pending?.assets ?? assets);
    const i = source.chapters.indexOf(scene.value);
    const index = card.memories.findIndex((m) => m.id === selected);
    viewer.show(
      window.BFYPublish
        ? output.replace(
            "</body>",
            '<small style="pointer-events:none;position:fixed;right:12px;bottom:14%;z-index:5000;background:#35172ddd;color:white;padding:5px 10px;border-radius:20px;font:12px system-ui">Birthday For You · Bản xem thử</small></body>',
          )
        : output,
      i,
      index,
    );
    $("#size").textContent = (new Blob([output]).size / 1e6).toFixed(2) + " MB";
    message(
      pending
        ? "Đang xem thử · Chưa lưu"
        : dirty
          ? "Có thay đổi chưa lưu"
          : "Chỉ trên máy này",
    );
  } catch (e) {
    fail(e);
  }
}
const status = $("#draft-status");
const library = $("#library");
let project;
function localError(error) {
  status.textContent =
    error?.message === "conflict"
      ? "Bản đã đổi ở tab khác. Lưu JSON để giữ chỉnh sửa."
      : "Không thể lưu trên máy. Kiểm tra dung lượng và lưu JSON.";
}
const state = createEditorState({
  snapshot: (validate) =>
    validate
      ? { card: structuredClone(card), assets: collect(card, assets).used }
      : { card, assets },
  status,
  failed: localError,
  saved: (revision) => {
    dirty = false;
    status.textContent = "Đã lưu trên máy · v" + revision;
    message("Chỉ trên máy này");
  },
});
const flush = state.flush;
const syncTitle = projectHeader({
  getProject: () => project,
  getCard: () => card,
  state,
  markNew: () => {
    state.schedule();
    dirty = true;
  },
});
function syncHistory() {
  $("#undo").disabled = !state.canUndo();
  $("#redo").disabled = !state.canRedo();
}
function changed(field) {
  undoSwitch = null;
  $("#undo-template")?.remove();
  state.change(field);
  syncTitle();
  syncHistory();
  dirty = true;
  clearTimeout(timer);
  message("Đang cập nhật…");
  timer = setTimeout(preview, 230);
}
function moveHistory(redo) {
  if (pending || $("#editor").hidden) return;
  const prior = state.move(redo);
  if (!prior) return;
  ({ card, assets } = prior);
  dirty = true;
  syncTitle();
  undoSwitch = null;
  syncHistory();
  scenes(scene.value);
  draw();
  preview();
}
$("#undo").onclick = () => moveHistory(false);
$("#redo").onclick = () => moveHistory(true);
document.addEventListener("keydown", (e) => {
  if (
    !(e.ctrlKey || e.metaKey) ||
    e.altKey ||
    $("#editor").hidden ||
    document.querySelector("dialog[open]") ||
    e.target.matches("input,textarea,select")
  )
    return;
  if (["z", "y"].includes(e.key.toLowerCase())) {
    e.preventDefault();
    moveHistory(e.shiftKey || e.key.toLowerCase() === "y");
  }
});
function scenes(prefer) {
  const current = pending?.card ?? card;
  names.end = activeTheme(current).copy.endTitle ?? "Cực quang";
  scene.replaceChildren();
  for (const id of current.chapters) {
    el("option", scene, names[id]).value = id;
  }
  if (current.chapters.includes(prefer)) scene.value = prefer;
  viewer.chapters();
}
function row(parent = panel) {
  const r = el("div", parent);
  r.className = "row";
  return r;
}
function button(parent, label, action, title) {
  const b = el("button", parent, label);
  b.onclick = action;
  if (title) {
    b.title = title;
    b.setAttribute("aria-label", title);
  }
  return b;
}
function field(parent, title, value, update, type = "text") {
  const label = el("label", parent, title),
    input = el(type === "area" ? "textarea" : "input", label);
  if (type === "area") input.rows = 4;
  else if (type === "date") {
    input.placeholder = "DD/MM/YYYY";
    input.maxLength = 10;
    value = value?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
  } else input.type = type;
  input.value = value ?? "";
  input.oninput = () => {
    update(
      type === "date"
        ? input.value.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1")
        : input.value,
    );
    changed(input);
  };
  return input;
}
function picker(parent, label, accept, multiple, apply) {
  const input = el("input", parent);
  input.type = "file";
  input.accept = accept;
  input.multiple = multiple;
  input.hidden = true;
  button(parent, label, () => input.click());
  input.onchange = async () => {
    const target = card;
    const wizard = quick.active;
    if (wizard) {
      $("#quick-actions").inert = true;
      $("#advanced").disabled = true;
    }
    try {
      const items = [];
      for (const f of input.files) {
        const ext = f.name
          .split(".")
          .at(-1)
          .toLowerCase()
          .replace("jpeg", "jpg");
        if (!accept.split(",").includes("." + ext))
          throw Error("Định dạng tệp không được hỗ trợ");
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(Error("Không đọc được tệp"));
          reader.readAsDataURL(f);
        });
        const mime = {
          jpg: "image/jpeg",
          png: "image/png",
          webp: "image/webp",
          mp3: "audio/mpeg",
          wav: "audio/wav",
          m4a: "audio/mp4",
        }[ext];
        const src = "data:" + mime + ";base64," + data.split(",")[1];
        if (multiple) {
          const im = new Image();
          im.src = src;
          await im.decode();
        }
        items.push({ src, ext });
      }
      if (items.length && card === target) {
        apply(items);
        redraw();
      }
    } catch (e) {
      fail(e);
    } finally {
      if (wizard) {
        $("#quick-actions").inert = false;
        $("#advanced").disabled = false;
      }
      input.value = "";
    }
  };
}
function redraw() {
  const y = panel.scrollTop;
  draw();
  panel.scrollTop = y;
  changed();
}
function controls(list, i, head, remove = true) {
  function move(by) {
    const next = i + by;
    [list[i], list[next]] = [list[next], list[i]];
    if (list === card.chapters) scenes(scene.value);
    redraw();
  }
  button(head, "↑", () => move(-1), "Đưa lên").disabled =
    i === (list === card.chapters ? 1 : 0);
  button(head, "↓", () => move(1), "Đưa xuống").disabled =
    i === list.length - (list === card.chapters ? 2 : 1);
  if (remove)
    button(
      head,
      "×",
      () => {
        list.splice(i, 1);
        redraw();
      },
      "Xóa",
    ).disabled = list.length < 2;
}
function item() {
  const wrap = el("div", panel);
  wrap.className = "item";
  return wrap;
}
function switchControls(lock) {
  for (const node of document.querySelectorAll(
    "#editor header,main>nav,#guide,aside footer",
  ))
    node.inert = lock;
}
function finishSwitch(apply) {
  if (!pending) return;
  const next = pending;
  pending = null;
  switchControls(false);
  if (apply) {
    card = next.card;
    assets = next.assets;
    changed();
    undoSwitch = true;
  }
  scenes(apply ? scene.value : next.scene);
  draw();
  if (apply) {
    clearTimeout(timer);
    message("Đã áp dụng " + next.target.name);
  } else {
    preview();
    if (next.query) {
      const search = panel.querySelector("input[type=search]");
      search.value = next.query;
      search.dispatchEvent(new Event("input"));
    }
  }
  panel.scrollTop = next.scroll;
  const target = Array.from(panel.querySelectorAll(".themes button")).find(
    (b) =>
      b.dataset.theme === next.target.id &&
      b.dataset.version === String(next.target.version),
  );
  target?.focus({ preventScroll: true });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !viewer.escape() && pending) finishSwitch(false);
});
function tryTheme(theme) {
  if (theme === activeTheme()) return;
  try {
    const next = stageSwitch(card, assets, activeTheme(), theme, background);
    if (next.issues.includes("voice"))
      throw Error(
        "Mẫu này không hỗ trợ lời thoại. Hãy chọn mẫu khác để giữ bản ghi.",
      );
    next.assets = collect(next.card, next.assets).used;
    next.scroll = panel.scrollTop;
    next.query = panel.querySelector("input[type=search]")?.value;
    next.scene = scene.value;
    pending = next;
    switchControls(true);
    panel.replaceChildren();
    el("h1", panel, "Xem thử " + theme.name);
    el(
      "p",
      panel,
      "Thay " +
        next.replaced +
        " ảnh mẫu. Giữ ảnh tải lên, lời chúc và quà của bạn.",
    );
    const actions = row();
    const cancel = button(actions, "Hủy", () => finishSwitch(false));
    cancel.id = "cancel-template";
    const apply = button(actions, "Áp dụng", () => finishSwitch(true));
    apply.id = "apply-template";
    apply.className = "primary";
    if (next.issues.length) {
      const label = el("label", panel);
      const accept = el("input", label);
      accept.type = "checkbox";
      apply.disabled = true;
      label.append(
        " Tắt phần không hỗ trợ trong bản gửi · " +
          next.issues
            .map(
              (id) =>
                names[id] ?? { lantern: "Đèn trời", puzzle: "Ghép ảnh" }[id],
            )
            .join(", "),
      );
      accept.onchange = () => (apply.disabled = !accept.checked);
    }
    scenes(scene.value);
    preview();
    panel.scrollTop = 0;
    cancel.focus();
    sheet.sync();
  } catch (error) {
    fail(error);
  }
}
function general() {
  el("h1", panel, "Thông tin thiệp");
  el("p", panel, "Điền tên và ngày sinh để cá nhân hóa lời mời.");
  field(panel, "Người nhận", card.recipient, (v) => (card.recipient = v));
  field(
    panel,
    "Ngày sinh (DD/MM/YYYY)",
    card.date,
    (v) => (card.date = v),
    "date",
  );
  field(
    panel,
    "Chữ ký cuối thư",
    card.sender,
    (v) => (card.sender = v),
  ).placeholder = "Tên người gửi";
  if (quick.active) return;
  el("h2", panel, "Mẫu thiệp");
  themeChoices();
  links();
}
function themeChoices() {
  const choices = row();
  choices.classList.add("themes");
  for (const theme of themes) {
    if (theme.status === "archived" && theme !== activeTheme()) continue;
    const b = button(choices, "", () => tryTheme(theme));
    b.dataset.theme = theme.id;
    b.dataset.version = theme.version;
    b.classList.toggle(
      "active",
      card.theme === theme.id && card.themeVersion === theme.version,
    );
    const img = el("img", b);
    img.className = "swatch";
    img.style.filter = theme.tokens.filter;
    img.src = thumbnail(theme.backgrounds.dawn);
    img.alt = "";
    const duplicate = themes.some((t) => t !== theme && t.name === theme.name);
    el("span", b, duplicate ? theme.name + " · v" + theme.version : theme.name);
  }
  const current = activeTheme();
  if (quick.active) return;
  const sample = button(panel, "Tạo thiệp mẫu " + current.name, async () => {
    const before = project;
    await flush();
    if (before !== project || !confirmReplace()) return;
    load(current.sample, {});
    state.schedule();
    dirty = true;
  });
  sample.id = "template-sample";
  if (undoSwitch) {
    const undo = button(panel, "Hoàn tác đổi mẫu", () => {
      moveHistory(false);
    });
    undo.id = "undo-template";
  }
}
function links() {
  el("h2", panel, "Liên kết cuối thiệp");
  (card.links || []).forEach((link, i) => {
    const r = row();
    field(r, "Tên", link[0], (v) => (link[0] = v));
    field(r, "URL", link[1], (v) => (link[1] = v), "url");
    button(
      r,
      "×",
      () => {
        card.links.splice(i, 1);
        redraw();
      },
      "Xóa liên kết",
    ).style.flex = "0 0 32px";
  });
  button(panel, "+ Thêm liên kết", () => {
    (card.links ??= []).push(["", ""]);
    redraw();
  });
}
let selected;
function album() {
  el("h1", panel, "Album · " + card.memories.length + " ảnh");
  if (quick.active && !quick.chapter("album", "Đưa album vào thiệp")) {
    el(
      "p",
      panel,
      "Thiệp sẽ dùng ảnh nền của mẫu. Ảnh đã thêm vẫn được giữ trong bản nháp.",
    );
    return;
  }
  const replace =
    quick.active &&
    card.memories.every((m) => m.file.startsWith("shared/")) &&
    JSON.stringify(card.memories) ===
      JSON.stringify(activeTheme().sample.memories);
  el(
    "p",
    panel,
    (replace ? "Ảnh tải lên sẽ thay bộ ảnh mẫu. " : "") +
      "Kéo ảnh hoặc dùng mũi tên để sắp xếp.",
  );
  picker(panel, "+ Thêm ảnh", ".jpg,.jpeg,.webp,.png", true, (items) => {
    if (replace) card.memories = [];
    for (const { src, ext } of items) {
      let n = card.memories.length + 1;
      while (
        card.memories.some((m) => m.id === "upload" + n) ||
        assets["photos/upload" + n + "." + ext]
      )
        n++;
      const id = "upload" + n,
        file = "photos/" + id + "." + ext;
      assets[file] = src;
      card.memories.push({
        id,
        file,
        alt: "Ảnh " + (card.memories.length + 1),
      });
    }
  });
  card.memories.forEach((m, i) => {
    const wrap = item(),
      head = row(wrap),
      img = el("img", head);
    img.src = assets[m.file];
    img.alt = m.alt;
    wrap.dataset.photo = i;
    reorderPhoto(img, wrap, (to) => {
      card.memories.splice(i, 1);
      card.memories.splice(to, 0, m);
      selected = m.id;
      redraw();
    });
    const title = el("b", head, i + 1 + ". " + (m.caption || m.alt));
    controls(card.memories, i, head);
    const d = el("details", wrap);
    d.ontoggle = () => {
      if (d.open) {
        selected = m.id;
        preview();
      }
    };
    el("summary", d, "Chỉnh kỷ niệm");
    field(d, "Chú thích", m.caption, (v) => {
      m.caption = v;
      title.textContent = i + 1 + ". " + (v || m.alt);
    });
    field(d, "Mô tả ảnh", m.alt, (v) => (m.alt = v));
    field(
      d,
      "Ngày chụp",
      m.date,
      (v) => {
        if (v) m.date = v;
        else delete m.date;
      },
      "date",
    );
    const focus = field(
      d,
      "Vị trí dọc trên bưu thiếp",
      m.focus ?? 29,
      (v) => {
        m.focus = +v;
        img.style.objectPosition = "50% " + v + "%";
      },
      "range",
    );
    focus.max = 100;
  });
}
function letter() {
  el("h1", panel, "Lá thư");
  if (quick.active) quick.suggestions();
  el("p", panel, "Dùng {recipient} ở chỗ muốn gọi tên người nhận.");
  field(
    panel,
    "Nội dung",
    card.letter.join("\n\n"),
    (v) => (card.letter = v.split(/\n\s*\n/)),
    "area",
  ).rows = quick.active ? 6 : 12;
  field(panel, "Chữ ký cuối thư", card.sender, (v) => (card.sender = v));
  if (quick.active) {
    if (activeTheme().capabilities.voice) audio();
    if (quick.chapter("present", "Kèm phiếu quà tặng")) gifts();
  }
}
function audio() {
  el("h1", panel, "Âm thanh");
  el(
    "p",
    panel,
    "Người nhận có thể bật nhạc trong thiệp. Nhạc sẽ tạm dừng khi phát lời nhắn thoại.",
  );
  if (!activeTheme().capabilities.voice) {
    el("p", panel, "Mẫu này không hỗ trợ lời nhắn thoại.");
    return;
  }
  el("h2", panel, "Lời nhắn thoại");
  picker(
    panel,
    card.voice ? "Đổi bản ghi" : "Thêm bản ghi",
    ".mp3,.wav,.m4a",
    false,
    ([{ src, ext }]) => {
      const file = "audio/message." + ext;
      assets[file] = src;
      card.voice = { file, transcript: "" };
    },
  );
  if (card.voice) {
    const player = el("audio", panel);
    player.controls = true;
    player.src = assets[card.voice.file];
    field(
      panel,
      "Bản chữ của lời nhắn",
      card.voice.transcript,
      (v) => (card.voice.transcript = v),
      "area",
    );
    button(panel, "Gỡ bản ghi", () => {
      delete card.voice;
      redraw();
    });
  }
}
function gifts() {
  el("h1", panel, "Phiếu quà tặng");
  card.gifts.forEach((g, i) => {
    const wrap = item(),
      head = row(wrap);
    el("b", head, "Phiếu " + (i + 1));
    controls(card.gifts, i, head);
    field(wrap, "Tên quà", g[0], (v) => (g[0] = v));
    field(wrap, "Nội dung", g[1], (v) => (g[1] = v), "area");
  });
  button(panel, "+ Thêm phiếu", () => {
    card.gifts.push(["Quà mới", "Cùng đi ăn bánh nhé!"]);
    redraw();
  });
}
function flow() {
  el("h1", panel, "Hành trình");
  const theme = resolveTheme(card.theme, card.themeVersion);
  el("h2", panel, names.end + " và đèn trời");
  const toggle = el("label", panel),
    box = el("input", toggle);
  box.type = "checkbox";
  box.id = "enable-lantern";
  box.disabled = !theme.capabilities.lantern;
  box.checked = card.lantern !== false;
  toggle.append(" Cho phép viết điều ước và thả đèn");
  box.onchange = () => {
    card.lantern = box.checked;
    scene.value = "end";
    changed();
  };
  const closing = field(
    panel,
    "Lời kết",
    card.closing ?? theme.copy.closing ?? defaultClosing,
    (v) => (card.closing = v),
    "area",
  );
  closing.onfocus = () => {
    scene.value = "end";
    preview();
  };
  el("h2", panel, "Trò chơi và lời nhắn ẩn");
  const play = el("label", panel),
    puzzle = el("input", play);
  puzzle.type = "checkbox";
  puzzle.checked = card.puzzle !== false;
  puzzle.id = "enable-puzzle";
  puzzle.disabled = !theme.capabilities.puzzle;
  play.append(" Ghép ảnh trong album");
  puzzle.onchange = () => {
    card.puzzle = puzzle.checked;
    scenes("album");
    changed();
  };
  const note = field(
    panel,
    "Lời nhắn trong quả cầu",
    card.surprise ?? defaultSurprise,
    (v) => (card.surprise = v),
    "area",
  );
  note.id = "surprise-note";
  note.maxLength = 240;
  note.onfocus = () => {
    scenes("album");
    preview();
  };
  el(
    "small",
    panel,
    "Chạm quả cầu 3 lần để mở lời nhắn. Dùng {recipient} cho tên người nhận. Để trống nếu muốn tắt.",
  );
  el("h2", panel, "Thứ tự chương");
  el(
    "p",
    panel,
    "Tắt Album để thay ảnh riêng bằng ảnh nền của mẫu. Tắt Mở quà để loại phiếu quà. Lời nhắn quả cầu vẫn được gửi nếu chưa xóa. JSON giữ đủ dữ liệu.",
  );
  const list = card.chapters;
  for (const id of [
    ...list,
    ...Object.keys(names).filter((id) => !list.includes(id)),
  ]) {
    const head = row(item()),
      check = el("input", head);
    check.type = "checkbox";
    check.checked = list.includes(id);
    check.disabled =
      !theme.chapters.includes(id) || ["intro", "end", "letter"].includes(id);
    check.setAttribute("aria-label", names[id]);
    check.onchange = () => {
      if (check.checked) list.splice(-1, 0, id);
      else list.splice(list.indexOf(id), 1);
      scenes(scene.value);
      redraw();
    };
    el("b", head, names[id]);
    if (check.checked && !["intro", "end"].includes(id))
      controls(list, list.indexOf(id), head, false);
  }
}
function templatePanel() {
  el("h1", panel, "Chọn mẫu thiệp");
  el("p", panel, "Xem thử với ảnh và lời chúc của bạn trước khi áp dụng.");
  const search = el("input", panel);
  search.type = "search";
  search.placeholder = "Tìm mẫu…";
  search.setAttribute("aria-label", "Tìm mẫu");
  themeChoices();
  search.oninput = () => {
    const q = searchable(search.value.trim());
    for (const b of panel.querySelectorAll(".themes button"))
      b.hidden = !searchable(b.textContent).includes(q);
  };
}
function design() {
  const t = activeTheme();
  el("h1", panel, "Thiết kế");
  el("h2", panel, t.name);
  el("p", panel, t.description);
  const palette = el("div", panel);
  palette.className = "palette";
  for (const color of t.palette) {
    const mark = el("span", palette);
    mark.style.backgroundColor = color;
    mark.title = color;
  }
  button(panel, "Đổi bảng màu theo mẫu", () =>
    document.querySelector('[data-tab="themes"]').click(),
  );
  el("h2", panel, "Tương tác trong thiệp");
  for (const [id, label, step] of [
    ["puzzle", "Ghép ảnh trong album", "album"],
    ["lantern", "Thả đèn cuối hành trình", "end"],
  ]) {
    if (!t.capabilities[id] || !card.chapters.includes(step)) continue;
    const line = el("label", panel);
    const box = el("input", line);
    box.type = "checkbox";
    box.checked = card[id] !== false;
    line.append(" " + label);
    box.onchange = () => {
      card[id] = box.checked;
      scenes(step);
      changed();
    };
  }
}
function draw() {
  panel.replaceChildren();
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
    b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
  });
  ({
    themes: templatePanel,
    card: general,
    album,
    letter,
    gifts,
    audio,
    flow,
    design,
    finish: quick.summary,
  })[tab]();
  sheet.sync();
}
function load(c, files, existing, guided) {
  const { used } = collect(c, files);
  const next = readProfile(c);
  clearTimeout(timer);
  pending = undoSwitch = null;
  switchControls(false);
  $("#workspace").hidden = true;
  $("#editor").hidden = false;
  if (!frame.isConnected) $("#stage").append(frame);
  card = next;
  assets = used;
  project = state.reset(existing);
  syncHistory();
  syncTitle();
  viewer.fit();
  window.scrollTo(0, 0);
  status.textContent = existing
    ? "Đã mở · v" + existing.revision
    : "Tự lưu trên máy khi chỉnh sửa";
  selected = undefined;

  dirty = false;
  quick.set(guided ? 2 : -1, guided);
  sheet.set(1);
  tab = guided ? "album" : "card";
  scenes(guided ? "album" : "intro");
  draw();
  preview();
}
function confirmReplace() {
  return !dirty || confirm("Bỏ các chỉnh sửa chưa lưu?");
}
$("#new").onclick = () => {
  if (!confirmReplace()) return;
  const initial = {
    ...seed.sample,
    id: "new",
    recipient: "Bạn",
    sender: "",
    letter: ["Chúc {recipient} một ngày sinh nhật thật vui!"],
  };
  load(initial, {});
  state.schedule();
  dirty = true;
  message("Thiệp mới dùng ảnh phong cảnh mẫu");
};
$("#open").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  try {
    const { assets: embedded, ...c } = JSON.parse(
      await e.target.files[0].text(),
    );
    if (confirmReplace()) {
      load(c, embedded ?? {});
      state.schedule();
      dirty = true;
    }
  } catch (err) {
    if ($("#editor").hidden)
      $("#notice").textContent = "Không mở được tệp dự án. " + err.message;
    else fail(err);
  } finally {
    e.target.value = "";
  }
};
$("#reset").onclick = () => {
  if (confirmReplace()) load(seed.card, seed.assets);
};
function download(json, reviewed) {
  try {
    const output = json
      ? JSON.stringify({ ...card, assets: collect(card, assets).used }, null, 2)
      : reviewed;
    downloadFile(output, card.recipient, json);
    if (json) dirty = false;
    message(json ? "Đã tạo JSON kèm tệp" : "Đã tạo HTML ngoại tuyến");
    return true;
  } catch (e) {
    fail(e);
    return false;
  }
}
async function showProjects() {
  if (!library.open) library.showModal();
  const list = $("#projects");
  list.textContent = "Đang đọc…";
  await flush();
  try {
    const items = await listDrafts();
    list.textContent = items.length ? "" : "Chưa có bản nháp nào.";
    for (const item of items.sort((a, b) => b.updated - a.updated)) {
      const entry = el("article", list);
      el(
        "strong",
        entry,
        item.recipient + (project.id === item.id ? " · Đang mở" : ""),
      );
      el(
        "small",
        entry,
        item.theme +
          " · v" +
          item.revision +
          " · " +
          new Date(item.updated).toLocaleString("vi-VN"),
      );
      const actions = row(entry);
      async function restore(copy, offset = 0) {
        try {
          const snapshot = await openDraft(item.id, item.revision - offset);
          if (!snapshot) throw Error("Bản đã thay đổi. Hãy mở lại danh sách.");
          if (!confirmReplace()) return;
          load(snapshot.card, snapshot.assets, copy ? undefined : item);
          if (copy) {
            changed();
            await flush();
          }
          library.close();
        } catch (error) {
          alert(error.message);
        }
      }
      button(actions, "Mở", () => restore(false));
      button(actions, "Nhân bản", () => restore(true));
      if (item.revision > 1)
        button(actions, "Mở bản trước", () => restore(true, 1));
      button(actions, "Xóa", async () => {
        if (!confirm("Chuyển thiệp gửi " + item.recipient + " vào thùng rác?"))
          return;
        try {
          await trash(item);
          if (project.id === item.id) {
            project = state.reset();
            syncTitle();
            syncHistory();
            dirty = true;
            status.textContent =
              "Đã chuyển vào thùng rác. Chỉnh sửa để tạo bản mới.";
          }
          await showProjects();
        } catch {
          alert("Không thể xóa. Hãy mở lại danh sách.");
        }
      });
    }
  } catch {
    list.textContent = "Không đọc được bộ nhớ trình duyệt. Hãy dùng Lưu JSON.";
  }
}
$("#drafts").onclick = showProjects;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !$("#editor").hidden) flush();
});
$("#save").onclick = () => download(true);
$("#save").setAttribute("aria-keyshortcuts", "Control+S Meta+S");
document.addEventListener("keydown", (e) => {
  if (
    !(e.ctrlKey || e.metaKey) ||
    e.altKey ||
    e.shiftKey ||
    e.key.toLowerCase() !== "s" ||
    $("#editor").hidden
  )
    return;
  e.preventDefault();
  if (pending || e.repeat) return;
  if (review.open) $("#review-backup").click();
  else if (!document.querySelector("dialog[open]")) download(true);
});
const review = $("#review"),
  confirmExport = $("#confirm-export");
let reviewRun = 0;
$("#review-backup").onclick = () => {
  $("#backup-note").textContent = download(true)
    ? "Đã yêu cầu tải bản sao riêng. Hãy giữ tệp JSON cho bạn."
    : "Chưa thể sao lưu. Quay lại để kiểm tra dữ liệu.";
};
const mb = (bytes) => (bytes / 1e6).toFixed(2) + " MB";
async function reviewExport() {
  const run = ++reviewRun;
  const source = card,
    edit = project.edit;
  const optimize = $("#optimize").checked;
  confirmExport.disabled = true;
  confirmExport.onclick = null;
  $("#send-options")?.remove();
  const size = $("#review-size"),
    warning = $("#review-warning");
  size.textContent = warning.textContent = "";
  const list = $("#review-content");
  list.replaceChildren();
  $("#review-recipient").textContent =
    "Gửi " + card.recipient + " · " + card.chapters.length + " chương";
  $("#sample-check").textContent = sampleCheck(card, activeTheme().sample);
  if (!review.open) review.showModal();
  $("#backup-note").textContent =
    "Bản sao JSON có cả nội dung đã tắt. Hãy giữ riêng tệp này.";
  try {
    const { used } = collect(card, assets, false);
    const album = card.chapters.includes("album");
    el(
      "li",
      list,
      album
        ? card.memories.length + " ảnh trong album"
        : "Đã loại album, quả cầu dùng ảnh nền của mẫu",
    );
    el(
      "li",
      list,
      card.chapters.includes("present")
        ? card.gifts.length + " phiếu quà"
        : "Đã loại phiếu quà",
    );
    el(
      "li",
      list,
      card.voice ? "Có lời thoại và bản chữ" : "Không có lời thoại",
    );
    el(
      "li",
      list,
      (card.surprise ?? defaultSurprise).trim()
        ? "Có lời nhắn ẩn trong quả cầu"
        : "Đã tắt lời nhắn ẩn",
    );
    for (const [label, url] of card.links ?? []) {
      let address;
      try {
        address = new URL(url);
      } catch {
        throw Error("Kiểm tra lại đường dẫn của " + label);
      }
      if (!address.hostname || address.username || address.password)
        throw Error("Kiểm tra lại đường dẫn của " + label);
      el("li", list, label + " · " + address.hostname);
    }
    const photos = Object.keys(used).filter((key) =>
      used[key].startsWith("data:image/"),
    );
    let count = 0,
      savedBytes = 0;
    for (const [i, name] of photos.entries()) {
      size.textContent = "Kiểm tra ảnh " + (i + 1) + "/" + photos.length;
      const src = used[name];
      let result;
      try {
        result = await checkPhoto(src, optimize && name.startsWith("photos/"));
      } catch {
        throw Error(
          "Không đọc được ảnh " + name + ". Hãy thay ảnh rồi thử lại.",
        );
      }
      if (run !== reviewRun || !review.open) return;
      if (result !== src) {
        // Base64 is ASCII. Each reference appears once in the HTML payload.
        savedBytes +=
          (src.length - result.length) *
          source.memories.filter((memory) => memory.file === name).length;
        used[name] = result;
        count++;
      }
    }
    if (source !== card || edit !== project.edit)
      throw Error("Thiệp đã thay đổi. Hãy mở lại bước kiểm tra.");
    const output = fill(
      template(),
      prepare(card, (name) => used[name]),
    );
    const bytes = new Blob([output]).size;
    size.textContent =
      "HTML · " +
      mb(bytes) +
      (count ? " · Giảm " + mb(savedBytes) + " từ " + count + " ảnh" : "");
    if (bytes > 15e6)
      warning.textContent =
        "Tệp trên 15 MB có thể mở chậm trên điện thoại. Cân nhắc bớt ảnh hoặc rút ngắn lời thoại.";
    if (window.BFYPublish) {
      const copy = structuredClone(card);
      if (!album)
        copy.memories = [
          {
            id: "fallback",
            file: activeTheme().backgrounds.dawn,
            alt: "Ảnh nền",
          },
        ];
      if (!copy.chapters.includes("present")) copy.gifts = [["Quà", "Quà"]];
      const media = Object.fromEntries(
        Object.entries(used).filter(([key]) => !key.startsWith("shared/")),
      );
      await window.BFYPublish.review(
        { card: copy, assets: media },
        () =>
          run === reviewRun &&
          review.open &&
          source === card &&
          edit === project.edit,
        flush,
      );
      return;
    }
    confirmExport.disabled = false;
    confirmExport.onclick = () => {
      if (source !== card || edit !== project.edit) return reviewExport();
      download(false, output);
      review.close();
    };
  } catch (error) {
    if (run !== reviewRun) return;
    size.textContent = "";
    warning.textContent = error.message;
  }
}
review.onclose = () => {
  reviewRun++;
  confirmExport.onclick = null;
};
$("#optimize").onchange = reviewExport;
$("#export").onclick = reviewExport;
function openTab(name) {
  if (pending) return;
  tab = name;
  sheet.open();
  draw();
  panel.scrollTop = 0;
  scenes(
    {
      themes: scene.value,
      design: scene.value,
      audio: "letter",
      card: "intro",
      album: "album",
      letter: "letter",
      gifts: "present",
      flow: "end",
      finish: "intro",
    }[tab],
  );
  preview();
  focusPanel();
}
function focusPanel() {
  const heading = panel.querySelector("h1");
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
document
  .querySelectorAll("[data-tab]")
  .forEach((b) => (b.onclick = () => openTab(b.dataset.tab)));

window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
const dashboard = mountDashboard({
  themes,
  background: thumbnail,
  icons,
  render: (theme) => html(theme.sample, {}),
  edit: (data, item, guided) => {
    load(data.card, data.assets, item, guided);
    window.BFYPublish?.track("start");
    queueMicrotask(focusPanel);
    if (!item) {
      state.schedule();
      dirty = true;
    }
  },
  openFile: () => $("#file").click(),
});
$("#home").onclick = async () => {
  await flush();
  if (dirty) {
    message(
      "Hãy sửa dữ liệu chưa hợp lệ hoặc lưu JSON trước khi rời trang.",
      true,
    );
    return;
  }
  clearTimeout(timer);
  frame.remove();
  frame.removeAttribute("srcdoc");
  panel.replaceChildren();
  $("#editor").hidden = true;
  state.clear();
  project = card = assets = undefined;
  await dashboard();
  $("#choose").focus({ preventScroll: true });
};
if (location.hash === "#editor" || document.body.dataset.start === "editor")
  load(seed.card, seed.assets);
else {
  frame.remove();
  dashboard(new URLSearchParams(location.search).get("template"));
}
