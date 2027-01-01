import {
  createIcons,
  Mail,
  MessageCircle,
  MessagesSquare,
  ArrowUp,
  Gift,
  PenLine,
  MailOpen,
  CirclePlay,
  Menu,
  X,
  Images,
  PanelsTopLeft,
  Send,
  Copy,
  Search,
  Link2,
  ArrowRight,
  ArrowUpRight,
  Heart,
  Users,
  House,
  Sparkles,
  Box,
  Eye,
  Cake,
  Flame,
  Check,
  Mic,
  MonitorSmartphone,
  QrCode,
  Maximize2,
} from "lucide";
createIcons({
  icons: {
    Mail,
    MessageCircle,
    MessagesSquare,
    ArrowUp,
    Gift,
    PenLine,
    MailOpen,
    CirclePlay,
    Menu,
    X,
    Images,
    PanelsTopLeft,
    Send,
    Copy,
    Search,
    Link2,
    ArrowRight,
    ArrowUpRight,
    Heart,
    Users,
    House,
    Sparkles,
    Box,
    Eye,
    Cake,
    Flame,
    Check,
    Mic,
    MonitorSmartphone,
    QrCode,
    Maximize2,
  },
});
const $ = (s) => document.querySelector(s);
$("#year").textContent = new Date().getFullYear();
$("#privacy").onclick = () => $("#sharing").showModal();
const root = new URL(document.body.dataset.root || "./", location.href);
const code = $("#code");
const message = $("#message");
const result = $("#result");
let pending;

const menu = $("#menu");
const links = $("#links");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
  links.classList.toggle("expanded", open);
  if (open) links.querySelector("a").focus();
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("focusin", (event) => {
  if (
    links.classList.contains("expanded") &&
    !menu.contains(event.target) &&
    !links.contains(event.target)
  )
    toggleMenu(false);
});
matchMedia("(max-width: 1000px)").addEventListener("change", ({ matches }) => {
  if (!matches) toggleMenu(false);
});
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});
if (code) {
  for (const link of document.querySelectorAll('a[href="#cards"]')) {
    link.onclick = () => code.focus({ preventScroll: true });
  }

  // Accept a slug, a current path or a legacy single-segment link.
  // Construct the request locally. Never fetch or navigate to an input URL.
  function cardPath(value) {
    let raw = value.trim();
    if (/^https?:\/\//i.test(raw)) {
      let url;
      try {
        url = new URL(raw);
      } catch {
        return;
      }
      if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname))
        return;
      raw = url.pathname;
    }
    if (raw.startsWith(root.pathname)) raw = raw.slice(root.pathname.length);
    const match = raw
      .toLowerCase()
      .match(
        /^\/?(?:cards\/)?([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/(?:index\.html)?)?$/,
      );
    return match && "cards/" + match[1] + "/";
  }

  function reset() {
    pending?.abort();
    result.hidden = true;
    message.textContent = "";
    code.removeAttribute("aria-invalid");
  }
  code.oninput = reset;
  $("#cards form").onsubmit = async (event) => {
    event.preventDefault();
    reset();
    const path = cardPath(code.value);
    if (!path) {
      code.setAttribute("aria-invalid", "true");
      message.textContent = "Nhập mã thiệp hoặc liên kết từ Birthday For You.";
      return;
    }
    pending = new AbortController();
    const { signal } = pending;
    message.textContent = "Đang tìm thiệp…";
    try {
      const response = await fetch(new URL(path, root), {
        method: "HEAD",
        signal,
      });
      if (signal.aborted) return;
      if (response.status === 404) {
        code.setAttribute("aria-invalid", "true");
        message.textContent =
          "Không tìm thấy thiệp. Hãy kiểm tra lại mã hoặc liên kết.";
        return;
      }
      if (!response.ok) throw Error();
      message.textContent = "";
      const link = $("#result .path");
      link.textContent = "/" + path;
      link.href = $("#open").href = path;
      result.hidden = false;
      $("#open").focus({ preventScroll: true });
    } catch {
      if (!signal.aborted)
        message.textContent = "Chưa thể kiểm tra liên kết. Vui lòng thử lại.";
    }
  };
}
let timer;
for (const button of document.querySelectorAll(".copy")) {
  button.onclick = async () => {
    const href = button.dataset.url
      ? new URL(button.dataset.url, location.href).href
      : button.parentElement.querySelector("a").href;
    try {
      await navigator.clipboard.writeText(href);
      clearTimeout(timer);
      $("#notice").textContent = "Đã sao chép liên kết";
      timer = setTimeout(() => ($("#notice").textContent = ""), 2200);
    } catch {
      const input = $("#clipboard input");
      input.value = href;
      $("#clipboard").showModal();
      input.select();
    }
  };
}

const prefKey =
  "birthday-studio:preferences:" + new URL("studio/", root).pathname;
function preferences() {
  try {
    return JSON.parse(localStorage.getItem(prefKey)) || {};
  } catch {
    return {};
  }
}
function loadStars() {
  const { stars } = preferences();
  return new Set(Array.isArray(stars) ? stars : []);
}
let stars = loadStars();
const favorites = document.querySelectorAll("[data-favorite]");
function paintStars() {
  for (const button of favorites)
    button.setAttribute(
      "aria-pressed",
      String(stars.has(button.dataset.favorite)),
    );
  const badge = $("#favorites span");
  badge.hidden = !stars.size;
  badge.textContent = stars.size;
  $("#favorites").setAttribute(
    "aria-label",
    "Mẫu yêu thích (" + stars.size + ")",
  );
}
for (const button of favorites) {
  button.onclick = () => {
    const key = button.dataset.favorite;
    if (stars.has(key)) stars.delete(key);
    else {
      stars.add(key);
      track("favorite_added", key);
    }
    try {
      localStorage.setItem(
        prefKey,
        JSON.stringify({ ...preferences(), stars: [...stars] }),
      );
    } catch {
      clearTimeout(timer);
      $("#notice").textContent = "Chỉ lưu được trong lần xem này.";
      timer = setTimeout(() => ($("#notice").textContent = ""), 3000);
    }
    paintStars();
    filterGallery();
  };
}
paintStars();
const normalize = (s) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
const query = $("#query");
const saved = $("#saved");
const items = Array.from(document.querySelectorAll(".gallery article"));
const filters = document.querySelectorAll(".filters button");
let recipient = "all";
let onlyStars = new URLSearchParams(location.search).get("favorites") === "1";

function filterGallery() {
  if (!query) return;
  const focusedCard = document.activeElement?.closest(".gallery article");
  saved.setAttribute("aria-pressed", String(onlyStars));
  for (const button of filters)
    button.setAttribute("aria-pressed", String(button.value === recipient));
  let count = 0;
  const q = normalize(query.value.trim());
  for (const item of items) {
    const match = normalize(
      [
        item.querySelector(".card-name").textContent,
        item.dataset.id,
        item.dataset.style,
      ].join(" "),
    ).includes(q);
    item.hidden =
      !match ||
      (recipient !== "all" &&
        !item.dataset.recipients.split(" ").includes(recipient)) ||
      (onlyStars &&
        !stars.has(item.querySelector("[data-favorite]").dataset.favorite));
    if (!item.hidden) count++;
  }
  $("#count").textContent = count + " mẫu";
  $("#empty").hidden = count > 0;
  $("#empty span").textContent =
    onlyStars && !stars.size
      ? "Bạn chưa lưu mẫu nào. Chọn trái tim trên thiệp để lưu mẫu."
      : "Không tìm thấy mẫu phù hợp.";
  if (focusedCard?.hidden) {
    const index = items.indexOf(focusedCard);
    const next =
      items.find((item, i) => i > index && !item.hidden) ||
      items.findLast((item) => !item.hidden);
    (next?.querySelector("[data-favorite]") || $("#empty button")).focus();
  }
}
if (query) {
  if (onlyStars) $(".search-tools").hidden = false;
  for (const button of filters) {
    button.onclick = () => {
      recipient = button.value;
      filterGallery();
    };
  }
  query.oninput = filterGallery;
  function showSaved(show) {
    onlyStars = show;
    const url = new URL(location.href);
    if (show) url.searchParams.set("favorites", "1");
    else url.searchParams.delete("favorites");
    history.replaceState(null, "", url);
    filterGallery();
  }
  saved.onclick = () => showSaved(!onlyStars);
  $("#search-link").onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    $(".search-tools").hidden = false;
    $("#templates").scrollIntoView();
    query.focus({ preventScroll: true });
  };
  if (location.hash === "#query") {
    $(".search-tools").hidden = false;
    query.focus();
  }
  $("#empty button").onclick = () => {
    query.value = "";
    recipient = "all";
    showSaved(false);
    ($(".search-tools").hidden ? filters[0] : query).focus();
  };
  filterGallery();
}
function reloadFavorites() {
  stars = loadStars();
  paintStars();
  filterGallery();
}
window.addEventListener("storage", (e) => {
  if (!e.key || e.key === prefKey) reloadFavorites();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) reloadFavorites();
});

// The multi-megabyte demo is loaded on demand. Removing the frame also stops
// playback and releases the 3D scene when the dialog is dismissed.
const preview = $("#demo-preview");
for (const link of document.querySelectorAll("[data-demo]")) {
  link.setAttribute("aria-haspopup", "dialog");
  link.onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    $("#demo-heading").textContent = link.dataset.title;
    $("#demo-open").href = link.href;
    const editor = new URL("studio/", root);
    editor.searchParams.set("template", link.dataset.demo);
    $("#demo-create").href = editor.href;
    const frame = document.createElement("iframe");
    frame.title = "Thiệp mẫu " + link.dataset.title;
    frame.setAttribute("sandbox", "allow-scripts allow-downloads");
    frame.src = link.href;
    $("#demo-stage").replaceChildren(frame);
    preview.showModal();
    track("demo_open", link.dataset.demo);
  };
}
preview.onclose = () => $("#demo-stage").replaceChildren();

// Local integration point only. No tracking service, history or customer
// data. A contact click is not a sent order or a confirmed payment.
function track(action, item) {
  window.dispatchEvent(
    new CustomEvent("birthday:store", { detail: { action, item } }),
  );
}
const current = $(".detail [data-favorite]")?.dataset.favorite;
if (current) track("view_template", current);
for (const button of document.querySelectorAll(
  ".detail .primary, #demo-create",
)) {
  button.addEventListener("click", () =>
    track("open_studio", new URL(button.href).searchParams.get("template")),
  );
}
if ($("#request")) {
  $("#request").addEventListener("submit", () =>
    track("review_order", $("#plan").value),
  );
  for (const channel of document.querySelectorAll(
    "#review-order .channels a",
  )) {
    channel.addEventListener("click", () => track("contact_click", channel.id));
  }
}
