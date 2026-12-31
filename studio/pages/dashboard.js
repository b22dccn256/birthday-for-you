import { viewport } from "../core/preview.js";
import { galleryFilters, featureNames, styles as labels } from "./gallery.js";
import { listProjects, updateProject } from "../drafts.js";
import {
  title,
  key,
  searchable,
  revision,
  duplicate,
  trash,
  backup,
} from "../core/projects.js";

const $ = (s) => document.querySelector(s);
function el(parent, tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}
function button(parent, label, run, cls, icon) {
  const b = el(parent, "button", cls);
  if (icon) el(b, "i").dataset.lucide = icon;
  if (label) b.append(label);
  b.onclick = async () => {
    if (b.disabled || b.getAttribute("aria-disabled") === "true") return;
    // Keep the trigger focusable so native dialogs can restore keyboard focus.
    b.setAttribute("aria-disabled", "true");
    try {
      await run();
    } catch (error) {
      const text =
        error.message === "conflict"
          ? "Dự án đã thay đổi ở tab khác. Hãy mở lại danh sách."
          : error.message;
      if ($("#popup").open) {
        $("#popup-body .error")?.remove();
        el($("#popup-body"), "p", "error", text).setAttribute("role", "alert");
      } else $("#notice").textContent = text;
    } finally {
      b.removeAttribute("aria-disabled");
    }
  };
  return b;
}
const prefKey = "birthday-studio:preferences:" + location.pathname;
function preferences() {
  try {
    return JSON.parse(localStorage.getItem(prefKey)) || {};
  } catch {
    return {};
  }
}
export function mountDashboard({
  themes,
  background,
  icons,
  render,
  edit,
  openFile,
}) {
  const catalog = themes.filter((t) => t.status !== "archived");
  const byKey = new Map(themes.map((t) => [key(t), t]));
  const list = $("#results"),
    dialog = $("#popup"),
    body = $("#popup-body"),
    search = $("#query");
  const pages = Array.from(document.querySelectorAll("[data-page]"));
  const images = new Map();
  const filter = galleryFilters($("#filters"), catalog, draw);
  let detailView;
  let quick = false;
  let contact;
  let page = "home",
    projects = [],
    sort = preferences().sort === "createdAt" ? "createdAt" : "updatedAt",
    generation = 0;
  let favorites = new Set(
    Array.isArray(preferences().stars) ? preferences().stars : [],
  );
  function store(patch) {
    try {
      localStorage.setItem(
        prefKey,
        JSON.stringify({ ...preferences(), ...patch }),
      );
    } catch {
      $("#notice").textContent = "Cài đặt chỉ có hiệu lực trong lần mở này.";
    }
  }
  function cover(parent, t) {
    if (!t) return;
    const src = t.backgrounds.dawn;
    if (!images.has(src)) {
      const [prefix, raw] = background(src).split(",");
      const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
      images.set(
        src,
        URL.createObjectURL(new Blob([bytes], { type: prefix.slice(5, -7) })),
      );
    }
    const img = el(parent, "img", "cover");
    img.alt = "";
    img.loading = "lazy";
    img.src = images.get(src);
    img.style.filter = t.tokens.filter;
    img.style.objectPosition = t.photoPositions?.[src] || "center";
  }
  function popup(label, cls = "") {
    body.replaceChildren();
    dialog.className = cls;
    el(body, "h2", null, label).id = "popup-title";
    dialog.showModal();
  }
  dialog.onclose = () => {
    detailView?.disconnect();
    detailView = undefined;
    body.replaceChildren();
  };
  function details(t) {
    popup(t.name, "detail");
    const headline = body.firstElementChild;
    const demo = el(body, "div", "detail-stage");
    const tools = el(demo, "div", "modes");
    for (const [mode, text, icon] of [
      ["phone", "Điện thoại", "smartphone"],
      ["desktop", "Máy tính", "monitor"],
    ]) {
      const btn = el(tools, "button");
      btn.dataset.device = mode;
      el(btn, "i").dataset.lucide = icon;
      btn.append(text);
    }
    const holder = el(demo, "div", "detail-frame");
    const frame = el(holder, "iframe");
    frame.title = "Xem thử " + t.name;
    frame.setAttribute("sandbox", "allow-scripts");
    const html = render(t);
    frame.srcdoc = html;
    const info = el(body, "div", "detail-info");
    info.append(headline);
    el(info, "p", null, t.description);
    const palette = el(info, "div", "palette");
    for (const color of t.palette)
      el(palette, "span").style.backgroundColor = color;
    el(info, "h3", null, t.chapters.length + " chương");
    const features = el(info, "ul");
    for (const feature of featureNames(t)) el(features, "li", null, feature);
    const tech = el(info, "details");
    el(tech, "summary", null, "Thông tin kỹ thuật");
    el(
      tech,
      "small",
      null,
      "Phiên bản mẫu " +
        t.version +
        " · Engine từ " +
        t.compatibility.minEngineVersion +
        " · HTML mẫu " +
        (new Blob([html]).size / 1e6).toFixed(2) +
        " MB",
    );
    button(info, "Dùng mẫu này", () => use(t), "primary", "plus");
    const star = button(
      info,
      "",
      () => {
        toggleStar(t);
        updateStar();
      },
      "detail-star",
      "heart",
    );
    const label = el(star, "span");
    function updateStar() {
      const active = favorites.has(key(t));
      star.setAttribute("aria-pressed", String(active));
      label.textContent = active ? "Bỏ yêu thích" : "Yêu thích";
    }
    updateStar();
    detailView = viewport(holder, frame, tools);
    icons();
  }
  function toggleStar(t) {
    const id = key(t);
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    store({ stars: [...favorites] });
    draw();
  }
  function use(t) {
    if (quick) {
      detailView?.disconnect();
      detailView = undefined;
      createCard(t);
      return;
    }
    body.querySelector("iframe")?.remove();
    edit({ card: t.sample, assets: {} });
    dialog.close();
  }
  function createCard(initial) {
    popup(initial ? "Bước 2/5 · Thông tin" : "Tạo thiệp sinh nhật");
    const form = el(body, "form", "new-card");
    const choose = el(el(form, "label", null, "Mẫu thiệp"), "select");
    for (const t of catalog) choose.add(new Option(t.name, key(t)));
    if (initial) choose.value = key(initial);
    const art = el(form, "div", "art");
    choose.onchange = () => {
      art.replaceChildren();
      cover(art, byKey.get(choose.value));
    };
    choose.onchange();
    const recipient = el(el(form, "label", null, "Người nhận"), "input");
    recipient.required = true;
    recipient.maxLength = 80;
    const date = el(el(form, "label", null, "Ngày sinh"), "input");
    date.type = "date";
    date.required = true;
    const sender = el(el(form, "label", null, "Người gửi (tùy chọn)"), "input");
    let relation, advanced;
    if (initial) {
      relation = el(
        el(form, "label", null, "Mối quan hệ để gợi ý lời chúc"),
        "select",
      );
      for (const label of ["Không chọn", "Bạn bè", "Gia đình", "Người thương"])
        relation.add(new Option(label));
    }
    const submit = el(
      form,
      "button",
      "primary",
      initial ? "Tiếp tục đến album" : "Bắt đầu chỉnh sửa",
    );
    submit.type = "submit";
    if (initial) {
      const actions = el(form, "div", "quick-options");
      const back = el(actions, "button", null, "Quay lại");
      back.type = "button";
      back.id = "choose-again";
      back.onclick = () => {
        contact = {
          recipient: recipient.value,
          date: date.value,
          sender: sender.value,
          relation: relation.selectedIndex,
        };
        dialog.close();
      };
      advanced = el(actions, "button", null, "Mở Studio nâng cao");
      if (contact) {
        recipient.value = contact.recipient;
        date.value = contact.date;
        sender.value = contact.sender;
        relation.selectedIndex = contact.relation;
        contact = undefined;
      }
    }
    recipient.oninput = () => recipient.setCustomValidity("");
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!recipient.value.trim()) {
        recipient.setCustomValidity("Nhập tên người nhận.");
        recipient.reportValidity();
        return;
      }
      const sample = byKey.get(choose.value).sample;
      try {
        edit(
          {
            card: {
              ...sample,
              ...(initial ? { surprise: "", links: [] } : {}),
              recipient: recipient.value.trim(),
              date: date.value,
              sender: sender.value.trim(),
            },
            assets: {},
          },
          undefined,
          initial && e.submitter !== advanced
            ? { relation: relation.selectedIndex }
            : null,
        );
        dialog.close();
      } catch {
        form.querySelector(".error")?.remove();
        el(
          form,
          "p",
          "error",
          "Kiểm tra lại tên người nhận và ngày sinh.",
        ).setAttribute("role", "alert");
      }
    };
    recipient.focus();
  }
  function heart(parent, active, label, run) {
    const b = button(parent, "", run, "favorite", "heart");
    b.setAttribute("aria-pressed", String(active));
    b.setAttribute(
      "aria-label",
      (active ? "Bỏ yêu thích " : "Yêu thích ") + label,
    );
  }
  function templateCard(grid, t) {
    const tile = el(grid, "article", "tile");
    tile.dataset.template = key(t);
    const art = button(tile, "", () => details(t), "art");
    art.setAttribute("aria-label", "Xem thử " + t.name);
    cover(art, t);
    heart(tile, favorites.has(key(t)), t.name, () => {
      toggleStar(t);
      Array.from(list.querySelectorAll("[data-template]"))
        .find((n) => n.dataset.template === tile.dataset.template)
        ?.querySelector(".favorite")
        ?.focus();
    });
    const caption = el(tile, "div", "caption27");
    el(caption, "h3", null, t.name);
    const info = el(caption, "div", "tagline");
    el(info, "span", null, labels[t.tags?.[0]] || t.tags?.[0] || "Sinh nhật");
    const swatches = el(info, "span", "swatches");
    for (const color of t.palette)
      el(swatches, "i").style.backgroundColor = color;
    const actions = el(caption, "div", "actions");
    button(actions, "Xem thử", () => details(t), "", "play");
    if (window.BFYPublish && t.id === "winter")
      button(actions, "Nắng ấm", () => use(byKey.get("amber@1")));
    button(actions, "Dùng mẫu", () => use(t), "use");
  }
  async function refresh() {
    const run = ++generation;
    try {
      const rows = await listProjects();
      if (run !== generation) return;
      projects = rows;
    } catch {
      projects = [];
      $("#notice").textContent =
        "Không đọc được bản nháp. Bạn vẫn có thể mở và sao lưu thiệp bằng JSON.";
    }
    draw();
  }
  function manage(item) {
    popup(title(item));
    const buttons = el(body, "div", "manage");
    const action = (label, fn, cls) =>
      button(
        buttons,
        label,
        async () => {
          await fn();
          dialog.close();
          await refresh();
        },
        cls,
      );
    const form = el(buttons, "form", "actions");
    const name = el(form, "input");
    name.value = title(item);
    name.maxLength = 100;
    name.required = true;
    name.setAttribute("aria-label", "Tên dự án");
    const rename = button(form, "Đổi tên", async () => {
      if (!name.value.trim()) throw Error("Hãy nhập tên dự án.");
      await updateProject(item, { name: name.value.trim() });
      dialog.close();
      await refresh();
    });
    rename.type = "button";
    form.onsubmit = (e) => {
      e.preventDefault();
      rename.click();
    };
    action("Nhân bản", () => duplicate(item));
    action("Sao lưu JSON", () => backup(item));
    if (item.revision > 1)
      action("Khôi phục v" + (item.revision - 1) + " thành bản sao", () =>
        duplicate(item, 1),
      );
    action("Chuyển vào thùng rác", () => trash(item), "danger");
  }
  function projectCard(grid, item) {
    const tile = el(grid, "article", "tile project");
    const t = byKey.get(item.theme + "@" + item.themeVersion);
    const open = async () => edit(await revision(item), item);
    const art = item.deletedAt
      ? el(tile, "div", "art")
      : button(tile, "", open, "art");
    art.setAttribute("aria-label", "Mở " + title(item));
    cover(art, t);
    if (!item.deletedAt)
      heart(tile, item.favorite, title(item), async () => {
        await updateProject(item, { favorite: !item.favorite });
        await refresh();
        (
          Array.from(list.querySelectorAll(".project"))
            .find((n) => n.dataset.project === item.id)
            ?.querySelector(".favorite") ?? search
        ).focus();
      });
    const caption = el(tile, "div", "caption27");
    el(caption, "h3", null, title(item));
    tile.dataset.project = item.id;
    el(
      caption,
      "div",
      "tagline",
      (t?.name || item.theme) +
        " · v" +
        item.revision +
        " · " +
        new Date(item.deletedAt || item.updatedAt).toLocaleDateString("vi-VN"),
    );
    if (item.deletedAt)
      button(caption, "Khôi phục", async () => {
        await trash(item);
        await refresh();
      });
    else {
      const more = button(caption, "", () => manage(item), "more", "ellipsis");
      more.setAttribute("aria-label", "Quản lý " + title(item));
    }
  }
  function group(label, items, create, overview, order) {
    const heading = el(list, "div", "group");
    el(heading, "h2", null, label);
    if (overview)
      button(heading, "Xem tất cả", () => go(overview), "link", "arrow-right");
    if (order && items.length > 1) {
      const s = el(heading, "select");
      s.setAttribute("aria-label", "Sắp xếp thiệp");
      s.add(new Option("Mới chỉnh sửa", "updatedAt"));
      s.add(new Option("Mới tạo", "createdAt"));
      s.value = sort;
      s.onchange = () => {
        sort = s.value;
        store({ sort });
        draw();
        list.querySelector(".group select")?.focus();
      };
    }
    const grid = el(list, "div", "tiles");
    for (const item of items) create(grid, item);
  }
  function draw() {
    const q = searchable(search.value.trim()),
      home = page === "home" && !q;
    $("#welcome").hidden = !home;
    list.replaceChildren();
    for (const node of pages) {
      if (node.dataset.page === page) node.setAttribute("aria-current", "page");
      else node.removeAttribute("aria-current");
    }
    const cards = projects
      .filter(
        (item) =>
          !!item.deletedAt === (page === "trash") &&
          (page !== "favorites" || item.favorite) &&
          searchable(title(item) + " " + item.recipient).includes(q),
      )
      .sort(
        (a, b) => b[home ? "updatedAt" : sort] - a[home ? "updatedAt" : sort],
      );
    const designs = filter(
      catalog.filter(
        (t) =>
          (!window.BFYPublish ||
            t.id !== "amber" ||
            page === "favorites" ||
            q) &&
          (page !== "favorites" || favorites.has(key(t))) &&
          searchable(
            [t.name, t.description, ...t.tags, labels[t.tags[0]]].join(" "),
          ).includes(q),
      ),
      page === "gallery",
    );
    if (page !== "gallery" && cards.length)
      group(
        home
          ? "Gần đây"
          : page === "trash"
            ? "Thùng rác"
            : page === "favorites"
              ? "Thiệp yêu thích"
              : "Thiệp của tôi",
        home ? cards.slice(0, 4) : cards,
        projectCard,
        home ? "projects" : null,
        !home && page !== "trash",
      );
    if (["home", "gallery", "favorites"].includes(page) && designs.length)
      group(
        home
          ? "Khám phá mẫu thiệp"
          : page === "favorites"
            ? "Mẫu yêu thích"
            : "Thư viện mẫu",
        home ? designs.slice(0, 4) : designs,
        templateCard,
        home ? "gallery" : null,
      );
    if (!list.childElementCount) {
      el(
        list,
        "h2",
        "empty",
        q || page === "gallery"
          ? "Không tìm thấy kết quả"
          : page === "trash"
            ? "Thùng rác đang trống"
            : page === "favorites"
              ? "Chưa có mục yêu thích"
              : "Chưa có thiệp nào",
      );
      if (q)
        button(list, "Xóa tìm kiếm", () => {
          search.value = "";
          draw();
          search.focus();
        });
      else if (page !== "trash" && page !== "gallery")
        button(list, "Chọn mẫu thiệp", () => go("gallery"), "primary");
    }
    icons();
  }
  function go(next, guided = false) {
    contact = undefined;
    quick = guided;
    $("#quick-intro").hidden = !guided;
    page = next;
    $("#notice").textContent = "";
    search.value = "";
    search.placeholder =
      page === "gallery"
        ? "Tìm mẫu thiệp…"
        : page === "projects" || page === "trash"
          ? "Tìm thiệp…"
          : "Tìm thiệp hoặc mẫu…";
    window.scrollTo(0, 0);
    return refresh();
  }
  for (const node of pages) node.onclick = () => go(node.dataset.page);
  search.oninput = draw;
  $("#choose").onclick = () => go("gallery", true);
  $("#leave-quick").onclick = () => go("gallery");
  $("#import").onclick = openFile;
  $("#create").onclick = () => createCard();
  $("#help").onclick = () => {
    popup("Trợ giúp");
    el(
      body,
      "p",
      null,
      "Chọn mẫu để tạo một thiệp mới. Chỉnh người nhận, album và lời chúc trong Studio, sau đó chọn Hoàn tất để kiểm tra và gửi thiệp.",
    );
    el(
      body,
      "p",
      null,
      "Bản nháp nằm trong trình duyệt này, theo đường dẫn Studio. Lưu JSON trước khi chuyển máy, đổi tên tệp Studio hoặc xóa dữ liệu trình duyệt.",
    );
    el(
      body,
      "p",
      null,
      "Hãy xem lại thiệp trước khi gửi. JSON là bản sao riêng có cả nội dung bị ẩn.",
    );
  };
  $("#settings").onclick = () => {
    popup("Cài đặt");
    el(body, "p", null, "Sắp xếp mặc định trong Thiệp của tôi");
    const order = el(body, "select");
    order.setAttribute("aria-label", "Sắp xếp mặc định");
    order.add(new Option("Mới chỉnh sửa", "updatedAt"));
    order.add(new Option("Mới tạo", "createdAt"));
    order.value = sort;
    order.onchange = () => {
      sort = order.value;
      store({ sort });
      draw();
    };
    el(
      body,
      "small",
      null,
      "Birthday Studio " +
        document.body.dataset.version +
        " · Dữ liệu lưu trên máy này.",
    );
  };
  return (template) => {
    $("#workspace").hidden = false;
    const selected =
      template &&
      catalog.find((t) => t.access === "free" && key(t) === template);
    if (selected) {
      const ready = go("gallery", true);
      createCard(selected);
      return ready;
    }
    return go("home");
  };
}
