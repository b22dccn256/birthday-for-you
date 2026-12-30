import { card } from "../config.js";
(() => {
  const one = (s) => document.querySelector(s),
    deck = one("#deck"),
    prints = [...deck.querySelectorAll("button")],
    motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let images = card.memories.map((m) => m.src),
    labels = card.memories.map(
      (m, i) => m.caption || m.alt || "Ảnh " + (i + 1),
    ),
    index = 0;
  let details = card.memories;
  function paint(step = 0) {
    index = (index + step + images.length) % images.length;
    prints.forEach((p, i) => {
      const pos = (index + i - 1 + images.length) % images.length;
      const img = p.querySelector("img");
      img.src = images[pos];
      img.style.objectPosition = details[pos]?.position ?? "";
      p.hidden = images.length === 1 && i !== 1;
    });
    prints[1].querySelector("span").textContent = labels[index];
    prints[1].setAttribute("aria-label", "Phóng to ảnh · " + labels[index]);
    const held = one(".card img");
    held.src = images[index];
    held.alt = prints[1].querySelector("img").alt =
      details[index]?.alt || labels[index];
    held.style.objectPosition =
      details[index]?.position ??
      "50% " +
        (images[index].startsWith("blob:")
          ? 42
          : (card.memories[index]?.focus ?? 29)) +
        "%";
    one("output").textContent =
      String(index + 1).padStart(2, "0") +
      " / " +
      String(images.length).padStart(2, "0");
    one("#prev").disabled = one("#next").disabled = images.length === 1;
    one("#browse").setAttribute(
      "aria-label",
      "Xem tất cả ảnh · " + one("output").textContent,
    );
    one("#orb img").src = images[index];
    one("#orb img").style.objectPosition = details[index]?.position ?? "";
    if (motion && step)
      one(".figure").animate(
        [
          { transform: "rotate(-1.8deg) translateY(-1.3%)" },
          { transform: "none" },
        ],
        { duration: 570 },
      );
    if (motion && step)
      prints[1].animate(
        [
          {
            transform:
              "translateX(" + step * 27 + "%) rotateY(" + step * 46 + "deg)",
            opacity: 0.45,
          },
          { transform: "rotate(-2deg)", opacity: 1 },
        ],
        { duration: 440, easing: "ease-out" },
      );
  }
  paint();
  const collection = one("#collection"),
    previews = one(".previews");
  one("#browse").onclick = () => {
    if (!previews.childElementCount) {
      images.forEach((src, i) => {
        const tile = document.createElement("button"),
          pic = new Image();
        pic.loading = "lazy";
        pic.decoding = "async";
        pic.alt = String(i + 1) + " · " + labels[i];
        pic.src = src;
        pic.style.objectPosition = details[i]?.position ?? "";
        const info = document.createElement("span");
        const date = details[i]?.date;
        const marker = document.createElement(date ? "time" : "small");
        if (date) marker.dateTime = date;
        marker.textContent = date
          ? date.split("-").reverse().join("/")
          : "Khoảnh khắc " + String(i + 1).padStart(2, "0");
        info.append(marker, document.createTextNode(labels[i]));
        pic.alt = details[i]?.alt || labels[i];
        tile.append(pic, info);
        tile.onclick = () => {
          index = i;
          paint();
          collection.close();
        };
        previews.append(tile);
      });
    }
    previews.querySelector("[aria-current]")?.removeAttribute("aria-current");
    const chosen = previews.children[index];
    chosen.setAttribute("aria-current", "true");
    collection.showModal();
    chosen.focus({ preventScroll: true });
    chosen.scrollIntoView({ block: "center" });
  };
  one("#timeline").onclick = (e) => {
    const on = previews.classList.toggle("timeline");
    e.currentTarget.setAttribute("aria-pressed", String(on));
    previews.children[index].scrollIntoView({ block: "center" });
  };
  one(".collection-bar button:last-child").onclick = () => collection.close();
  one("#prev").onclick = prints[0].onclick = () => paint(-1);
  one("#next").onclick = prints[2].onclick = () => paint(1);
  let start = null,
    swiped = false;
  deck.addEventListener("pointerdown", (e) => {
    start = e.clientX;
    swiped = false;
  });
  deck.ondragstart = () => false;
  deck.addEventListener("pointerup", (e) => {
    if (start !== null && Math.abs(e.clientX - start) > 35) {
      swiped = true;
      paint(e.clientX < start ? 1 : -1);
    }
    start = null;
  });
  deck.addEventListener(
    "click",
    (e) => {
      if (swiped) {
        e.stopPropagation();
        swiped = false;
      }
    },
    true,
  );
  deck.onkeydown = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      paint(e.key === "ArrowRight" ? 1 : -1);
    }
  };
  one(".card").onclick = prints[1].onclick = () => {
    one("#zoom img").alt = details[index]?.alt || labels[index];
    one("#zoom img").src = images[index];
    one("#zoom").showModal();
  };
  one("#zoom button").onclick = () => one("#zoom").close();
  one("#choose").onclick = () => one("#files").click();
  one("#files").onchange = async (e) => {
    const urls = Array.from(e.target.files, (f) => URL.createObjectURL(f));
    const valid = (
      await Promise.all(
        urls.map(async (u) => {
          const im = new Image();
          im.src = u;
          try {
            await im.decode();
            return u;
          } catch {
            URL.revokeObjectURL(u);
          }
        }),
      )
    ).filter(Boolean);
    if (!valid.length) return;
    previews.replaceChildren();
    images
      .filter((u) => u.startsWith("blob:"))
      .forEach((u) => URL.revokeObjectURL(u));
    images = valid;
    details = [];
    labels = images.map(
      (_, i) => card.recipient + " · " + String(i + 1).padStart(2, "0"),
    );
    index = 0;
    paint();
    one("#choose").textContent = "Đổi ảnh trên máy";
  };

  if (motion)
    deck.onpointermove = (e) => {
      if (e.pointerType === "mouse") {
        const b = deck.getBoundingClientRect();
        deck.style.transform =
          "perspective(1000px) rotateY(" +
          ((e.clientX - b.left) / b.width - 0.5) * 14 +
          "deg)";
        deck.style.setProperty(
          "--shine",
          (100 * (e.clientX - b.left)) / b.width + "%",
        );
      }
    };
  deck.onpointerleave = () => (deck.style.transform = "");
})();
