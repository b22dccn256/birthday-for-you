import photo0 from "../../assets/photos/01-Facebook.jpg";
import photo1 from "../../assets/photos/02-Instagram.jpg";
import photo2 from "../../assets/photos/03-Instagram.jpg";
import photo3 from "../../assets/photos/04-Instagram.jpg";
import photo4 from "../../assets/photos/05-Facebook.jpg";
import photo5 from "../../assets/photos/06-Instagram.jpg";
import photo6 from "../../assets/photos/07-Facebook.jpg";
import photo7 from "../../assets/photos/08-Instagram.webp";
import photo8 from "../../assets/photos/09-Instagram.webp";
import photo9 from "../../assets/photos/10-Instagram.webp";
import photo10 from "../../assets/photos/11-Instagram.webp";
import photo11 from "../../assets/photos/12-Instagram.webp";
import photo12 from "../../assets/photos/13-Instagram.webp";
import photo13 from "../../assets/photos/14-Instagram.webp";
import photo14 from "../../assets/photos/15-Instagram.webp";
import photo15 from "../../assets/photos/16-Instagram.webp";
import photo16 from "../../assets/photos/17-Instagram.webp";
import photo17 from "../../assets/photos/18-Instagram.webp";
import photo18 from "../../assets/photos/19-Instagram.webp";
import photo19 from "../../assets/photos/20-Instagram.webp";
import photo20 from "../../assets/photos/21-Instagram.webp";
import photo21 from "../../assets/photos/22-Instagram.webp";
import photo22 from "../../assets/photos/23-Instagram.webp";
import photo23 from "../../assets/photos/24-Instagram.webp";
import photo24 from "../../assets/photos/25-Instagram.webp";
import photo25 from "../../assets/photos/26-Instagram.webp";
import photo26 from "../../assets/photos/27-Instagram.webp";
import photo27 from "../../assets/photos/28-Instagram.webp";
import photo28 from "../../assets/photos/29-Instagram.webp";
import photo29 from "../../assets/photos/30-Instagram.webp";
import photo30 from "../../assets/photos/31-Instagram.webp";
import photo31 from "../../assets/photos/32-Instagram.webp";
import photo32 from "../../assets/photos/33-Instagram.webp";
import photo33 from "../../assets/photos/34-Instagram.webp";
import photo34 from "../../assets/photos/35-Instagram.webp";
import photo35 from "../../assets/photos/36-Instagram.webp";
import photo36 from "../../assets/photos/37-Instagram.webp";
(() => {
  const one = (s) => document.querySelector(s),
    deck = one("#deck"),
    prints = [...deck.querySelectorAll("button")],
    motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let images = [
      photo0,
      photo1,
      photo2,
      photo3,
      photo4,
      photo5,
      photo6,
      photo7,
      photo8,
      photo9,
      photo10,
      photo11,
      photo12,
      photo13,
      photo14,
      photo15,
      photo16,
      photo17,
      photo18,
      photo19,
      photo20,
      photo21,
      photo22,
      photo23,
      photo24,
      photo25,
      photo26,
      photo27,
      photo28,
      photo29,
      photo30,
      photo31,
      photo32,
      photo33,
      photo34,
      photo35,
      photo36,
    ],
    labels = [
      "Hôm nay là của cậu",
      "Nắng bên ô cửa",
      "Một chút dịu dàng",
      "Chuyện trong trang sách",
      "Một phút thảnh thơi",
      "Dạo quanh bờ hồ",
      "Thêm một điều ước",
      "Tuổi mới, dáng mới",
      "Ôm cả tuổi vui",
      "Tặng cậu một bông",
      "Đang nghĩ món gì?",
      "Hai phần vui vẻ",
      "Một chiều có hoa",
      "Cười gấp đôi",
      "Sắc đỏ đầu năm",
      "Sau cành mai",
      "Một nhành tháng Hai",
      "Nắng đậu trên tay",
      "Cười cùng hoa",
      "Dưới vòm lá",
      "Một ly thật mát",
      "Nắng qua tán cây",
      "A lô, đi chơi nhé?",
      "Thêm một ly nữa",
      "Góc phố cũ",
      "Đổi vai nhiếp ảnh",
      "Bùa vui vẻ",
      "Một chút phép màu",
      "Gửi cậu trái tim",
      "Qua ống kính",
      "Lạc giữa kệ sách",
      "Hồ chiều lộng gió",
      "Khi phố lên đèn",
      "Gió bên sông",
      "Một ngày thảnh thơi",
      "Biển và cậu",
      "Cười lên, Trần ơi!",
    ],
    index = 0;
  // Vertical framing of the wider keepsake, keyed by the printed photo number.
  // The original and the full-screen view always retain the complete picture.
  const focusY = {
    2: 18,
    4: 13,
    5: 16,
    6: 0,
    7: 16,
    9: 18,
    10: 14,
    11: 13,
    12: 7,
    13: 9,
    14: 14,
    16: 60,
    18: 15,
    20: 66,
    21: 45,
    22: 62,
    24: 16,
    27: 15,
    28: 4,
    30: 14,
    31: 12,
    32: 41,
    37: 43,
  };
  function paint(step = 0) {
    index = (index + step + images.length) % images.length;
    prints.forEach((p, i) => {
      p.querySelector("img").src =
        images[(index + i - 1 + images.length) % images.length];
      p.hidden = images.length === 1 && i !== 1;
    });
    prints[1].querySelector("span").textContent = labels[index];
    const held = one(".card img");
    held.src = images[index];
    held.classList.toggle("diptych", images[index] === photo5);
    held.style.objectPosition =
      "50% " +
      (images[index].startsWith("blob:") ? 42 : (focusY[index + 1] ?? 29)) +
      "%";
    one("output").textContent =
      String(index + 1).padStart(2, "0") +
      " / " +
      String(images.length).padStart(2, "0");
    one("#prev").disabled = one("#next").disabled = images.length === 1;
    one("#orb img").src = images[index];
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
        tile.append(pic);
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
  one("#collection button").onclick = () => collection.close();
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
    one("#zoom img").alt = labels[index];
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
