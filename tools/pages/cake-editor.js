// Free checkout only. The main preview and the issued link use the same template.
window.BFYCake = async function (get, mode) {
  "use strict";
  const el = (id) => document.getElementById(id);
  if (mode !== "production") {
    el("test-mode").textContent =
      mode === "demo"
        ? "Bản thử trên máy. Thiệp sẽ mất khi tắt máy chủ."
        : "SePay Sandbox · Chỉ dùng dữ liệu thử nghiệm.";
  }
  const [{ shell }, colors] = await Promise.all([
    get("preview.json"),
    get("colors.json"),
  ]);
  const form = el("personalize");
  const frame = el("sample");
  const words = el("words");
  const enlarged = el("cake-full");
  const book = el("wish-book");
  const submit = el("purchase-action");
  const ideas = [
    [
      "Bạn thân",
      "Mừng sinh nhật cậu! Chúc cậu một năm có thật nhiều chuyến đi vui, những buổi sáng được ngủ nướng và lúc nào cũng có tớ để rủ đi ăn bánh.",
    ],
    [
      "Người thương",
      "Điều anh thích nhất ở ngày hôm nay là được thấy em cười khi thổi nến. Mong bao nhiêu sinh nhật nữa, mình vẫn được ngồi cạnh nhau như thế.",
    ],
    [
      "Gia đình",
      "Con chúc mẹ sinh nhật thật vui, luôn khỏe và có nhiều thời gian làm những điều mẹ thích. Cuối tuần này để con vào bếp, mẹ chỉ việc chọn món nhé!",
    ],
    [
      "Đồng nghiệp",
      "Chúc bạn tuổi mới có những dự định khiến mình háo hức mỗi sáng và những buổi tối thong thả bên người thân. Mừng sinh nhật bạn!",
    ],
  ];
  let color = colors[0],
    request = crypto.randomUUID(),
    ready = false;
  function draft() {
    return {
      name: el("recipient").value.trim(),
      signature: el("signature").value.trim(),
      words: words.value.trim(),
      color,
    };
  }
  function example() {
    const data = draft();
    data.name ||= "Minh Anh";
    data.words ||=
      "Chúc cậu một tuổi mới thật dịu dàng. Mong cậu có nhiều ngày vui đến mức quên nhìn đồng hồ, nhiều cái ôm thật lâu và thật nhiều lý do để mỉm cười.";
    return data;
  }
  function previewMarkup() {
    return shell.replace("/*CARD*/", () =>
      JSON.stringify(example()).replaceAll("<", "\\u003c"),
    );
  }
  function render() {
    el("length").textContent = words.value.length + " / 1600";
    // This frame is a sandboxed srcdoc with an opaque origin. It never loads remote URLs.
    if (ready)
      frame.contentWindow.postMessage(
        { type: "cake-content", data: example() },
        "*",
      );
  }
  function changed() {
    request = crypto.randomUUID();
    el("feedback").textContent = "";
    render();
  }
  function selected(letter) {
    el("see-cake").setAttribute("aria-pressed", String(!letter));
    el("see-letter").setAttribute("aria-pressed", String(letter));
  }
  function switchScene(letter) {
    selected(letter);
    if (ready)
      frame.contentWindow.postMessage({ type: "cake-switch", letter }, "*");
  }
  let enlargeLetter = false;
  window.addEventListener("message", (event) => {
    if (
      event.source === el("full-scene").contentWindow &&
      enlarged.open &&
      event.data?.type === "cake-ready" &&
      enlargeLetter
    ) {
      event.source.postMessage({ type: "cake-switch", letter: true }, "*");
      return;
    }
    if (event.source !== frame.contentWindow) return;
    if (event.data?.type === "cake-ready") {
      ready = true;
      render();
      if (el("see-letter").getAttribute("aria-pressed") === "true")
        switchScene(true);
    } else if (event.data?.type === "cake-scene") selected(event.data.letter);
  });
  el("see-cake").onclick = () => switchScene(false);
  el("see-letter").onclick = () => switchScene(true);
  el("open-mobile").onclick = el("show-preview").onclick = (event) => {
    enlargeLetter =
      event.currentTarget.id === "show-preview" &&
      el("see-letter").getAttribute("aria-pressed") === "true";
    el("full-scene").srcdoc = previewMarkup();
    enlarged.showModal();
  };
  enlarged.onclose = () => el("full-scene").removeAttribute("srcdoc");
  for (const c of colors) {
    const button = document.createElement("button");
    button.type = "button";
    button.value = c.id;
    button.textContent = c.name;
    button.style.setProperty("--tone", c.accent);
    button.style.setProperty("--petal", c.soft);
    button.style.setProperty("--deep", c.ink);
    button.style.setProperty("--wash", c.paper);
    button.setAttribute("aria-pressed", String(color === c));
    button.onclick = () => {
      color = c;
      for (const other of el("swatches").children)
        other.setAttribute("aria-pressed", String(button === other));
      changed();
    };
    el("swatches").append(button);
  }
  el("ideas").onclick = () => {
    el("idea-info").textContent = words.value.trim()
      ? "Chọn một lời chúc để thêm vào cuối thư của bạn."
      : "Chọn lời chúc bạn thích rồi sửa lại theo cách của mình.";
    const extra = words.value.trimEnd().length + (words.value.trim() ? 2 : 0);
    for (const [index, button] of [...el("messages").children].entries()) {
      button.disabled = extra + ideas[index][1].length > words.maxLength;
    }
    if (el("messages").querySelector("button:disabled"))
      el("idea-info").textContent +=
        " Một số lời chúc quá dài để thêm vào thư này.";
    book.showModal();
  };
  for (const [label, message] of ideas) {
    const button = document.createElement("button");
    const title = document.createElement("strong");
    title.textContent = label;
    button.append(title, message);
    button.onclick = () => {
      words.value = [words.value.trimEnd(), message]
        .filter(Boolean)
        .join("\n\n");
      words.dispatchEvent(new Event("input", { bubbles: true }));
      book.close();
      words.focus();
    };
    el("messages").append(button);
  }
  form.oninput = (event) => {
    event.target.setCustomValidity("");
    if (event.target.id === "agree") return;
    changed();
    const showLetter = event.target.id !== "recipient";
    if (el("see-letter").getAttribute("aria-pressed") !== String(showLetter))
      switchScene(showLetter);
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = draft();
    if (!data.name || !data.words) {
      const field = !data.name ? el("recipient") : words;
      field.setCustomValidity(
        !data.name ? "Hãy nhập tên người nhận." : "Hãy viết lời chúc.",
      );
      field.reportValidity();
      return;
    }
    submit.disabled = true;
    submit.querySelector("span").textContent = "Đang tạo thiệp…";
    try {
      await get("api/checkout", {
        tier: "FREE",
        expected: 0,
        request,
        input: { ...data, color: color.id },
        consent: el("agree").checked,
      });
      location.assign("/my-templates/");
    } catch (e) {
      el("feedback").textContent = e.message;
      submit.disabled = false;
      submit.querySelector("span").textContent = "Tạo link và QR";
    }
  };
  frame.srcdoc = previewMarkup();
  form.hidden = false;
};
