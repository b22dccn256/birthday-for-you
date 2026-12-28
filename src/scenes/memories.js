(() => {
  const one = (s) => document.querySelector(s),
    album = one("#album"),
    party = one("#party"),
    back = one("#back"),
    deck = one("#deck"),
    prints = [...deck.querySelectorAll("button")],
    motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  function landscape(n) {
    const sky = ["#789cc4", "#273b66", "#e2b197"][n],
      light = ["#fff2d4", "#fff9ec", "#fff0c7"][n];
    let svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 520"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="' +
      sky +
      '"/><stop offset="1" stop-color="#e7eff5"/></linearGradient></defs><rect width="500" height="520" fill="url(#a)"/><circle cx="' +
      [337, 158, 295][n] +
      '" cy="134" r="49" fill="' +
      light +
      '"/>';
    for (let i = 0; i < 80; i++)
      svg +=
        '<circle cx="' +
        ((i * 79) % 500) +
        '" cy="' +
        ((i * i * 17) % 320) +
        '" r="' +
        ((i % 3) + 0.5) +
        '" fill="#ffffff88"/>';
    for (let k = 0; k < 3; k++) {
      let p = "M-10 530";
      for (let x = -10; x <= 520; x += 8)
        p +=
          "L" +
          x +
          " " +
          (260 +
            k * 64 +
            Math.sin(x * 0.015 + n + k * 3) * 47 +
            Math.cos(x * 0.036 + n) * 13 +
            Math.sin(x * 1.2) * 4);
      svg +=
        '<path d="' +
        p +
        'V530Z" fill="' +
        ["#b3cadd", "#7795b2", "#426385"][k] +
        '"/>';
    }
    svg += '<path fill="#edf4fb" d="M0 406Q143 370 308 421T500 393V520H0Z"/>';
    for (let i = 0; i < 21; i++) {
      let x = (i * 73 + n * 30) % 515,
        y = 407 + i * 5,
        h = (0.18 + i * 0.049) * (Math.abs(x - 250) / 150 + 0.25);
      svg +=
        '<g transform="translate(' +
        x +
        " " +
        y +
        ") scale(" +
        h +
        ')"><path fill="#1f405e" d="M0 -116L-20 -64H-10L-31 -29H-18L-41 0H41L18 -29H31L10 -64H20Z"/><path fill="#f6faff" d="M0 -116L-21 -62L0 -78L20 -62Z M-12 -60L-30 -30L0 -48L28 -32L8 -58L0 -64Z"/></g>';
    }
    return (
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg + "</svg>")
    );
  }
  let images = [
      landscape(0),
      one(".backup").src,
      landscape(1),
      one(".man").src,
      landscape(2),
    ],
    labels = [
      "Một ngày bình yên",
      "Một điều ước",
      "Một đêm đầy sao",
      "Người đưa thư",
      "Một khởi đầu mới",
    ],
    index = 0;
  function paint(step = 0) {
    index = (index + step + images.length) % images.length;
    prints.forEach((p, i) => {
      p.querySelector("img").src =
        images[(index + i - 1 + images.length) % images.length];
      p.hidden = images.length === 1 && i !== 1;
    });
    prints[1].querySelector("span").textContent = labels[index];
    one(".card img").src = images[index];
    one("output").textContent =
      String(index + 1).padStart(2, "0") +
      " / " +
      String(images.length).padStart(2, "0");
    one("#prev").disabled = one("#next").disabled = images.length === 1;
    one("#orb img").src = images[index];
    if (motion && step)
      one(".figure").animate(
        [{ transform: "rotate(-4deg) scale(1.04)" }, { transform: "none" }],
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
  prints[1].onclick = () => {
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
    images
      .filter((u) => u.startsWith("blob:"))
      .forEach((u) => URL.revokeObjectURL(u));
    images = valid;
    labels = images.map((_, i) => "Trần · " + String(i + 1).padStart(2, "0"));
    index = 0;
    paint();
    one("#choose").textContent = "Đổi ảnh · Chỉ lưu trong lần xem này";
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
