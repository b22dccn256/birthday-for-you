import photo0 from "../../assets/photos/01-Facebook.jpg";
import photo1 from "../../assets/photos/02-Instagram.jpg";
import photo2 from "../../assets/photos/03-Instagram.jpg";
import photo3 from "../../assets/photos/04-Instagram.jpg";
import photo4 from "../../assets/photos/05-Facebook.jpg";
import photo5 from "../../assets/photos/06-Instagram.jpg";
import photo6 from "../../assets/photos/07-Facebook.jpg";
(() => {
  const one = (s) => document.querySelector(s),
    album = one("#album"),
    party = one("#party"),
    back = one("#back"),
    deck = one("#deck"),
    prints = [...deck.querySelectorAll("button")],
    motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let images = [photo0, photo1, photo2, photo3, photo4, photo5, photo6],
    labels = [
      "Hôm nay là của cậu",
      "Nắng bên ô cửa",
      "Một chút dịu dàng",
      "Chuyện trong trang sách",
      "Một phút thảnh thơi",
      "Dạo quanh bờ hồ",
      "Thêm một điều ước",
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
