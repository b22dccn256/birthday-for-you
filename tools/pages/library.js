import {
  Mail,
  MessageCircle,
  MessagesSquare,
  ArrowUp,
  createIcons,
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
  Flower2,
  Orbit,
  Snowflake,
  Sun,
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
    Flower2,
    Orbit,
    Snowflake,
    Sun,
  },
});

const $ = (s) => document.querySelector(s);
$("#year").textContent = new Date().getFullYear();
$("#privacy").onclick = () => $("#sharing").showModal();
const root = new URL("./", location.href);
const code = $("#code");
const message = $("#message");
const result = $("#result");
let pending;

const menu = $("#menu");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
  $("#links").classList.toggle("expanded", open);
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});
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

let timer;
for (const button of document.querySelectorAll(".copy")) {
  button.onclick = async () => {
    const href = button.parentElement.querySelector("a").href;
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

const normalize = (s) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
const query = $("#query");
query.oninput = () => {
  for (const item of document.querySelectorAll("article")) {
    item.hidden = !normalize(
      item.querySelector("h3").textContent +
        " " +
        item.querySelector("a").getAttribute("href"),
    ).includes(normalize(query.value.trim()));
  }
  $("#empty").hidden = !!$("article:not([hidden])");
};
$("#empty button").onclick = () => {
  query.value = "";
  query.oninput();
  query.focus();
};
