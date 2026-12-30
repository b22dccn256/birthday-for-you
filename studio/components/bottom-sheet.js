const $ = (s) => document.querySelector(s);
export function bottomSheet() {
  const editor = $("#editor"),
    nav = $("#editor nav"),
    extra = $("#extra-tabs"),
    handle = $("#sheet-handle"),
    more = $("#more"),
    panel = $("#panel");
  const narrow = matchMedia("(max-width: 899px)");
  const phone = matchMedia("(max-width: 599px)");
  const view = window.visualViewport;
  let level = 1,
    drag,
    moved = false;
  function set(n) {
    level = Math.max(0, Math.min(n, 2));
    editor.dataset.sheet = ["low", "mid", "high"][level];
    $("#sheet-down").disabled = level === 0;
    $("#sheet-up").disabled = level === 2;
    handle.setAttribute("aria-expanded", String(level > 0));
  }
  function menu(on) {
    nav.classList.toggle("extra-open", on);
    extra.setAttribute("aria-expanded", String(on));
  }
  function layout() {
    const buttons = [$("#drafts"), $("#save")];
    if (phone.matches) more.querySelector("div").prepend(...buttons);
    else more.before(...buttons);
    menu(false);
    more.open = false;
    viewport();
  }
  function viewport() {
    const h = view?.height ?? innerHeight;
    const active = document.activeElement;
    const typing =
      panel.contains(active) && active.matches("input,textarea,select");
    const keyboard = narrow.matches && typing && innerHeight - h > 100;
    editor.classList.toggle("typing", keyboard);
    if (!narrow.matches || view?.scale > 1) return;
    editor.style.setProperty("--visible", h + "px");
    editor.style.setProperty("--top", (view?.offsetTop ?? 0) + "px");
    if (typing)
      requestAnimationFrame(() => {
        if (document.activeElement !== active || !active.isConnected) return;
        const a = active.getBoundingClientRect(),
          b = panel.getBoundingClientRect();
        if (a.bottom > b.bottom || a.top < b.top)
          active.scrollIntoView({ block: "nearest" });
      });
  }
  for (const event of ["resize", "scroll"])
    view?.addEventListener(event, viewport);
  window.addEventListener("resize", viewport);
  editor.addEventListener("focusin", viewport);
  editor.addEventListener("focusout", () => requestAnimationFrame(viewport));
  phone.addEventListener("change", layout);
  narrow.addEventListener("change", layout);
  $("#mobile-reset").onclick = () => $("#reset").click();
  extra.onclick = () => {
    const open = !nav.classList.contains("extra-open");
    menu(open);
    if (open)
      nav.querySelector("[data-tab=gifts]").focus({ preventScroll: true });
  };
  document.addEventListener("click", (e) => {
    if (!extra.contains(e.target)) menu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("extra-open")) {
      menu(false);
      extra.focus();
    }
  });
  $("#sheet-up").onclick = () => set(level + 1);
  $("#sheet-down").onclick = () => set(level - 1);
  handle.onclick = (e) => {
    if (!moved || !e.detail) set(level === 1 ? 2 : 1);
    moved = false;
  };
  handle.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    handle.setPointerCapture(e.pointerId);
    drag = e.clientY;
    moved = false;
  };
  handle.onpointercancel = () => {
    drag = undefined;
  };
  handle.onpointerup = (e) => {
    if (drag === undefined) return;
    const delta = drag - e.clientY;
    drag = undefined;
    if (Math.abs(delta) > 20) {
      moved = true;
      set(
        level +
          Math.sign(delta) * (Math.abs(delta) > innerHeight * 0.35 ? 2 : 1),
      );
    }
  };
  function sync() {
    const title = panel.querySelector("h1")?.textContent || "Chỉnh sửa";
    handle.querySelector("strong").textContent = title;
    handle.setAttribute(
      "aria-label",
      title + " · Đổi chiều cao bảng chỉnh sửa",
    );
    extra.classList.toggle(
      "active",
      !!nav.querySelector("button.active[data-tab]:nth-child(n+5)"),
    );
  }
  set(1);
  layout();
  return {
    set,
    sync,
    open: () => {
      if (!level) set(1);
      menu(false);
    },
  };
}

// The thumbnail is the drag handle. The arrow buttons remain usable by keyboard.
export function reorderPhoto(image, row, move) {
  image.draggable = false;
  image.classList.add("photo-handle");
  image.title = "Kéo để sắp xếp ảnh";
  let target;
  const clear = () => {
    target?.classList.remove("drop-photo");
    target = null;
  };
  image.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    image.setPointerCapture(e.pointerId);
  };
  image.onpointermove = (e) => {
    if (!image.hasPointerCapture(e.pointerId)) return;
    clear();
    const candidate = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-photo]");
    if (candidate && candidate !== row) {
      target = candidate;
      target.classList.add("drop-photo");
    }
  };
  image.onpointercancel = image.onlostpointercapture = clear;
  image.onpointerup = () => {
    const index = target?.dataset.photo;
    clear();
    if (index !== undefined) move(Number(index));
  };
}
