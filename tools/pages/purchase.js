(() => {
  "use strict";
  const el = (id) => document.getElementById(id);
  const page = document.querySelector(".purchase")?.dataset.page;
  const query = new URLSearchParams(location.search);
  const money = (n) => n.toLocaleString("vi-VN") + "đ";
  const owned = "/my-templates/";
  const draftKey = "bfy-cake-draft";
  async function get(path, body) {
    let response;
    try {
      response = await fetch("/" + path, {
        cache: "no-store",
        ...(body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : {}),
      });
    } catch {
      throw Error(
        "Mất kết nối. Hãy kiểm tra lại đơn trước khi thanh toán lần nữa.",
      );
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !Object.keys(data).length)
      throw Object.assign(
        Error(data.error || "Chưa nhận được phản hồi. Vui lòng thử lại."),
        { status: response.status },
      );
    return data;
  }
  async function prices() {
    const { plans, current } = await get("api/offers");
    if (!current) return;
    for (const link of document.querySelectorAll("#self .plan a")) {
      const tier = new URL(link.href).searchParams.get("plan");
      const plan = plans.find((p) => p.id === tier);
      if (!plan) continue;
      const card = link.closest(".plan");
      const active = current.plan.id === tier;
      card.classList.toggle("featured", active);
      card.querySelector(".recommend")?.remove();
      card.querySelector("strong").textContent = active
        ? "Đã mua"
        : plan.included
          ? "Đã bao gồm"
          : "Thêm " + money(plan.due);
      if (plan.included) link.href = owned;
      link.className = active ? "primary" : "play";
      link.textContent = plan.included ? "Mở mẫu đã mua" : "Nâng gói";
      link.setAttribute(
        "aria-label",
        link.textContent +
          " " +
          (plan.included ? current.plan.name : plan.name),
      );
    }
  }
  function account({ current, latest }) {
    el("account-help").hidden = false;
    el("restore-help").hidden = !!current;
    el("backup-help").hidden = !current && !latest && page !== "checkout";
    el("backup").onclick = async () => {
      el("backup").disabled = true;
      el("recovery-key").hidden = true;
      try {
        const { code } = await get("api/backup", {});
        el("recovery-key").value = code;
        el("recovery-key").hidden = false;
        el("recovery-key").select();
        el("help-status").textContent =
          "Sao chép và cất mã ở nơi an toàn. Bạn sẽ không xem lại được mã này.";
      } catch (e) {
        el("help-status").textContent = e.message;
      } finally {
        el("backup").disabled = false;
      }
    };
    el("restore").onsubmit = async (event) => {
      event.preventDefault();
      const btn = el("restore").querySelector("button");
      btn.disabled = true;
      try {
        await get("api/restore", {
          code: el("restore").elements.code.value.trim(),
        });
        location.replace(owned);
      } catch (e) {
        el("help-status").textContent = e.message;
        btn.disabled = false;
      }
    };
    if (latest && page !== "payment") {
      const link = document.createElement("a");
      link.href = "../payment/?invoice=" + latest.invoice;
      link.textContent = "Kiểm tra đơn " + latest.invoice;
      el("pending").append(
        "Bạn còn đơn " +
          money(latest.amount) +
          " đang chờ. Nếu đã chuyển tiền, đừng thanh toán lại. ",
        link,
      );
      el("pending").hidden = false;
    }
  }
  function confirmation() {
    el("confirmation").hidden = false;
    const invoice = query.get("invoice");
    const progress = el("progress");
    if (!/^BFY[A-F0-9]{20}$/.test(invoice || "")) {
      progress.textContent =
        "Mã đơn không hợp lệ. Hãy mở Mẫu của tôi để kiểm tra.";
      return;
    }
    el("invoice").textContent = "Đơn " + invoice;
    const interrupted = ["cancel", "error"].includes(query.get("result"));
    let timer;
    async function check(count = 0) {
      clearTimeout(timer);
      el("retry").hidden = true;
      try {
        // A return URL is not a receipt. Only the server can grant access.
        const order = await get(
          "api/orders/" + invoice,
          count % 4 === 0 ? {} : null,
        );
        el("invoice").textContent =
          "Đơn " + invoice + " · " + money(order.amount);
        if (order.state === "paid" && order.granted) {
          progress.textContent = "Đã nhận thanh toán. Đang mở mẫu của bạn…";
          location.replace(owned);
          return;
        }
        if (order.state !== "pending") {
          progress.textContent =
            order.state === "paid"
              ? "Gói gốc không còn hiệu lực. Hãy liên hệ cửa hàng kèm mã đơn."
              : "Giao dịch đã hủy. Đơn này không cấp quyền sử dụng.";
          return;
        }
        progress.textContent = interrupted
          ? "Bạn đã rời bước thanh toán. Nếu đã chuyển tiền, hãy kiểm tra lại đơn."
          : "Đang chờ SePay xác nhận. Nếu đã chuyển tiền, bạn không cần thanh toán lại.";
      } catch (e) {
        progress.textContent = e.message;
        if (e.status === 404 || e.status === 401) return;
      }
      if (!interrupted && count < 24)
        timer = setTimeout(() => check(count + 1), 3000);
      else el("retry").hidden = false;
    }
    el("retry").onclick = () => check();
    check();
  }
  function checkout({ action, fields }) {
    const form = document.createElement("form");
    form.action = action;
    form.method = "POST";
    for (const [name, value] of Object.entries(fields)) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }
    document.body.append(form);
    form.submit();
  }
  async function readFile(file, photo) {
    const formats = photo
      ? ["image/jpeg", "image/png", "image/webp"]
      : ["audio/mpeg", "audio/wav", "audio/x-wav"];
    if (!formats.includes(file.type))
      throw Error("Chọn ảnh JPG, PNG, WebP hoặc lời nhắn MP3, WAV.");
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error("Không đọc được tệp đã chọn."));
      reader.readAsDataURL(file);
    });
    if (photo) {
      const img = new Image();
      img.src = data;
      await img.decode().catch(() => {
        throw Error("Không mở được ảnh đã chọn.");
      });
      if (img.naturalWidth * img.naturalHeight > 24000000)
        throw Error("Hãy chọn ảnh nhỏ hơn 24 megapixel.");
    }
    return data;
  }
  async function media(plan) {
    const photos = [...el("photos").files],
      voice = el("voice").files[0];
    if (photos.length > plan.photos)
      throw Error("Gói này cho phép tối đa " + plan.photos + " ảnh.");
    if (voice && !plan.voice) throw Error("Gói này chưa hỗ trợ giọng nói.");
    if (
      photos.reduce((n, f) => n + f.size, voice?.size || 0) >
      15 * 1024 * 1024
    )
      throw Error("Tổng dung lượng ảnh và âm thanh tối đa 15 MB.");
    const result = [];
    for (const photo of photos) result.push(await readFile(photo, true));
    return { photos: result, voice: voice ? await readFile(voice, false) : "" };
  }
  async function editor({ current, plans, mode }) {
    const paid = page === "owned";
    const [{ shell, plan, invoice }, colors] = await Promise.all([
      get(paid ? "api/template" : "preview.json"),
      get("colors.json"),
    ]);
    const btn = el("purchase-action"),
      tier = el("tier"),
      feedback = el("feedback");
    const inputs = ["recipient", "signature", "words"];
    let draft;
    try {
      draft = JSON.parse(sessionStorage.getItem(draftKey));
      if (paid) sessionStorage.removeItem(draftKey);
    } catch {}
    for (const id of inputs)
      if (typeof draft?.[id] === "string") el(id).value = draft[id];
    let color = colors.find((c) => c.id === draft?.color) || colors[0];
    function content(example) {
      return {
        name: el("recipient").value.trim() || (example ? "An" : ""),
        signature: el("signature").value.trim(),
        words:
          el("words").value.trim() ||
          (example ? "Chúc cậu tuổi mới thật nhiều niềm vui!" : ""),
        color,
      };
    }
    function render(template, card) {
      return template.replace("/*CARD*/", () =>
        JSON.stringify(card).replaceAll("<", "\\u003c"),
      );
    }
    let attachments = { photos: [], voice: "" };
    function show() {
      el("sample").srcdoc = render(shell, { ...content(true), ...attachments });
    }
    let timeout;
    for (const id of inputs)
      el(id).oninput = () => {
        clearTimeout(timeout);
        timeout = setTimeout(show, 400);
      };
    for (const c of colors) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = c.name;
      button.style.setProperty("--tone", c.accent);
      button.setAttribute("aria-pressed", c === color);
      button.onclick = () => {
        color = c;
        for (const b of el("swatches").children)
          b.setAttribute("aria-pressed", b === button);
        show();
      };
      el("swatches").append(button);
    }
    el("show-preview").onclick = async () => {
      try {
        feedback.textContent = "";
        if (paid) attachments = await media(plan);
        show();
        el("sample").scrollIntoView({ block: "center" });
      } catch (e) {
        feedback.textContent = e.message;
      }
    };
    const selected = () => plans.find((p) => p.id === tier.value);
    let request;
    function update() {
      const p = paid ? plan : selected();
      if (!paid) request = crypto.randomUUID();
      el("benefit").textContent = [
        "Thổi nến và mở thư",
        p.photos && "Tối đa " + p.photos + " ảnh",
        p.voice && "Một lời nhắn thoại",
      ]
        .filter(Boolean)
        .join(" · ");
      el("balance").textContent = paid
        ? "Đã mở khóa · " + p.name
        : p.included
          ? "Bạn đã có mẫu này"
          : current
            ? "Nâng gói " +
              money(p.price) +
              " − " +
              money(current.plan.price) +
              " = " +
              money(p.due)
            : "Thanh toán một lần · " + money(p.due);
      btn.textContent = paid
        ? "Tải thiệp HTML"
        : p.included
          ? "Mở mẫu đã mua"
          : mode === "demo"
            ? "Thử thanh toán"
            : "Thanh toán qua SePay";
      btn.disabled = false;
    }
    el("pick").hidden = paid;
    el("kind").textContent = paid
      ? "Bánh và thư · " + plan.name
      : "Bánh và thư · Tự làm";
    el("explain").textContent = paid
      ? "Chỉnh thiệp và tải về để gửi tặng. Bạn có thể quay lại tạo thêm thiệp với gói này."
      : "Thử viết lời chúc trước khi mua. Sau khi thanh toán, bạn có thể dùng lại mẫu cho nhiều dịp sinh nhật.";
    el("terms").textContent = paid
      ? "Nội dung nằm trên thiết bị này. Tổng dung lượng tệp tối đa 15 MB. Hãy lưu mã khôi phục bên dưới trước khi xóa cookie hoặc đổi máy."
      : "Bản thử chỉ hiển thị bánh và thư. Gói có ảnh hoặc lời nhắn thoại sẽ mở các mục này sau thanh toán. Lời chúc được giữ tạm trong tab này. Hãy lưu mã khôi phục bên dưới để dùng trên máy khác.";
    if (paid) {
      el("receipt").hidden = false;
      el("receipt-number").textContent = "Đã thanh toán · " + invoice;
      el("save-access").onclick = () => {
        el("backup-help").open = true;
      };
      el("photo-field").hidden = !plan.photos;
      el("photo-label").textContent =
        "Album tối đa " + plan.photos + " ảnh (JPG, PNG, WebP)";
      el("voice-field").hidden = !plan.voice;
      el("upgrade").hidden = plans.every((p) => p.included);
    } else {
      for (const p of plans)
        tier.add(
          new Option(
            p.name +
              " · " +
              (p.included
                ? "Đã mua"
                : money(p.due) + (current ? " nâng cấp" : "")),
            p.id,
          ),
        );
      tier.value = plans.find((p) => p.id === query.get("plan"))?.id || "ANH";
      tier.onchange = update;
    }
    el("personalize").onsubmit = async (event) => {
      event.preventDefault();
      if (btn.disabled) return;
      btn.disabled = true;
      tier.disabled = true;
      feedback.textContent = "";
      try {
        if (!paid) {
          const p = selected();
          if (p.included) {
            location.assign(owned);
            return;
          }
          try {
            const data = { color: color.id };
            for (const id of inputs) data[id] = el(id).value;
            sessionStorage.setItem(draftKey, JSON.stringify(data));
          } catch {}
          const order = await get("api/checkout", {
            tier: p.id,
            expected: p.due,
            request,
          });
          checkout(order);
          return;
        }
        const card = content(false);
        if (!card.name || !card.words)
          throw Error("Hãy nhập người nhận và lời chúc để tải thiệp.");
        const access = await get("api/template");
        if (access.plan.id !== plan.id)
          throw Error("Gói đã thay đổi. Hãy tải lại trang.");
        attachments = await media(access.plan);
        show();
        const html = render(access.shell, { ...card, ...attachments });
        const url = URL.createObjectURL(
          new Blob([html], { type: "text/html;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "Birthday-For-You.html";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        feedback.textContent =
          "Đã tạo thiệp. Mở tệp HTML trong trình duyệt để xem hoặc gửi tệp cho người nhận.";
      } catch (e) {
        feedback.textContent = e.message;
      }
      btn.disabled = false;
      tier.disabled = false;
    };
    el("editor-area").hidden = false;
    update();
    show();
  }
  async function init() {
    const offers = await get("api/offers");
    if (offers.mode !== "production") {
      el("test-mode").hidden = false;
      el("test-mode").textContent =
        offers.mode === "demo"
          ? "Mô phỏng cục bộ · Không chuyển tiền thật. Quyền thử được xóa khi máy chủ khởi động lại."
          : "SePay Sandbox · Chỉ thử nghiệm, không chuyển tiền thật.";
    }
    account(offers);
    if (page === "payment") return confirmation();
    if (page === "owned" && !offers.current) {
      el("empty-account").hidden = false;
      return;
    }
    await editor(offers);
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  if (!page) {
    // The static list still works while the account service is unavailable.
    prices().catch(() => {});
    return;
  }
  init().catch((e) => {
    el("error").textContent = e.message;
  });
})();
