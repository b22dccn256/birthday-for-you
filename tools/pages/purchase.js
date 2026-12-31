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
  function account({ current, latest, cards, credits, emailEnabled, pending }) {
    const hasAccess = current || cards.length || credits.length || latest;
    el("account-help").hidden = false;
    el("restore-help").hidden = !!hasAccess;
    el("backup-help").hidden = !hasAccess && page !== "checkout";
    el("email-help").hidden = !emailEnabled;
    if (emailEnabled && location.hash === "#email-help") {
      el("email-help").open = true;
      requestAnimationFrame(() => el("email-help").scrollIntoView());
    }
    el("verify-email").onsubmit = async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const { email, code } = form.elements;
      const button = form.querySelector("button");
      button.disabled = true;
      try {
        const result = await get("api/email", {
          email: email.value.trim(),
          code: code.hidden ? undefined : code.value.trim(),
        });
        if (result.verified) {
          location.replace(owned + "?verified=1");
          return;
        }
        email.readOnly = true;
        code.hidden = false;
        code.required = true;
        code.focus();
        button.textContent = "Xác nhận";
        el("help-status").textContent =
          "Kiểm tra hộp thư. Không chia sẻ mã này.";
      } catch (e) {
        el("help-status").textContent = e.message;
      } finally {
        button.disabled = false;
      }
    };
    if (emailEnabled && query.get("verified") === "1")
      el("help-status").textContent = "Đã xác nhận email trên trình duyệt này.";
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
    if (page !== "payment")
      for (const latest of pending) {
        const link = document.createElement("a");
        link.href = "../payment/?invoice=" + latest.invoice;
        link.textContent = "Kiểm tra đơn " + latest.invoice;
        const discard = document.createElement("button");
        discard.className = "service-link";
        discard.textContent = "Xóa nội dung đơn chờ";
        discard.onclick = async () => {
          if (
            !confirm(
              "Xóa bản gửi trên máy chủ? Thao tác này không hủy giao dịch SePay. Nếu tiền đến sau, bạn sẽ có lượt tạo lại thiệp.",
            )
          )
            return;
          discard.disabled = true;
          try {
            await get("api/orders/" + latest.invoice + "/discard", {});
            location.reload();
          } catch (e) {
            el("help-status").textContent = e.message;
            discard.disabled = false;
          }
        };
        el("pending").append(
          "Bạn còn đơn " +
            money(latest.amount) +
            " đang chờ. Nếu đã chuyển tiền, đừng thanh toán lại. ",
          link,
          " · ",
          discard,
          document.createElement("br"),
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
        "Mã đơn không hợp lệ. Hãy mở Thiệp của tôi để kiểm tra.";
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
          progress.textContent = "Đã nhận thanh toán. Đang mở thiệp của bạn…";
          location.replace(owned);
          return;
        }
        if (order.state !== "pending") {
          progress.textContent =
            order.state === "paid"
              ? "Không thể phát hành thiệp. Hãy liên hệ cửa hàng kèm mã đơn."
              : "Giao dịch đã hủy. Đơn này không phát hành thiệp.";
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
  function dashboard({ cards, credits, current, plans }) {
    el("sent").hidden = false;
    el("count-info").textContent = cards.length
      ? "Chia sẻ link hoặc tải mã QR để in kèm quà. Hãy lưu mã khôi phục trước khi đổi máy."
      : "Chưa có thiệp đang hoạt động. Nếu đã gửi thiệp trên máy khác, hãy khôi phục quyền bên dưới.";
    el("save-code").hidden = el("backup-help").hidden;
    el("save-code").onclick = () => {
      el("backup-help").open = true;
    };
    const when = (t) =>
      new Date(t).toLocaleString("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      });
    el("legacy").hidden = !current;
    for (const credit of credits) {
      const link = document.createElement("a");
      link.className = "service-link";
      link.href = "../collections/";
      link.textContent =
        "Dùng lượt " +
        credit.plan.name +
        " · Còn " +
        credit.remaining +
        " lượt đến " +
        when(credit.expires);
      el("credits").append(link);
    }
    for (const card of cards) {
      const item = document.createElement("article");
      const path = "/api/cards/" + card.id + "/";
      item.innerHTML = `<img alt="Mã QR mở thiệp" loading="lazy" width="156" height="156">
        <div><h2></h2><p></p>
        <input readonly aria-label="Liên kết gửi người nhận">
        <div class="actions"><button class="primary">Sao chép link</button>
        <a class="play" download="Thiep-QR.png">Tải QR</a>
        <a class="service-link" target="_blank" rel="noreferrer">Mở thiệp</a>
        <a class="service-link" download>Tải HTML</a>
        <button class="service-link">Xóa thiệp</button></div>
        <small role="status"></small></div>`;
      const [qr, open, html] = item.querySelectorAll("a");
      const [copy, remove] = item.querySelectorAll("button");
      const field = item.querySelector("input");
      const status = item.querySelector("small");
      const plan = plans.find((p) => p.id === card.tier);
      item.querySelector("img").src = qr.href = path + "qr";
      item.querySelector("h2").textContent = "Gửi " + card.recipient;
      item.querySelector("p").textContent =
        plan.name +
        " · " +
        (card.scheduled > Date.now()
          ? "Mở từ " + when(card.scheduled)
          : card.opened
            ? "Link đã được mở"
            : "Sẵn sàng gửi") +
        " · Hết hạn " +
        when(card.expires) +
        (card.invoice ? " · " + card.invoice : "");
      open.href = field.value = card.url;
      html.hidden = !card.download;
      if (card.download) html.href = path + "html";
      field.onclick = () => field.select();
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(card.url);
          status.textContent = "Đã sao chép liên kết.";
        } catch {
          field.select();
          status.textContent = "Đã chọn liên kết. Hãy sao chép thủ công.";
        }
      };
      remove.onclick = async () => {
        if (
          !confirm(
            "Xóa vĩnh viễn nội dung thiệp trên máy chủ và ngừng chia sẻ? Bạn sẽ không được hoàn lượt. Bản đã tải vẫn xem được.",
          )
        )
          return;
        try {
          await get("api/cards/" + card.id + "/remove", {});
          location.replace(owned);
        } catch (e) {
          status.textContent = e.message;
        }
      };
      el("card-list").append(item);
    }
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
  async function legacyEditor() {
    const [{ shell, plan, invoice }, colors] = await Promise.all([
      get("api/template"),
      get("colors.json"),
    ]);
    const btn = el("purchase-action"),
      feedback = el("feedback");
    const inputs = ["recipient", "signature", "words"];
    let draft;
    try {
      draft = JSON.parse(sessionStorage.getItem(draftKey));
      sessionStorage.removeItem(draftKey);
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
        attachments = await media(plan);
        show();
        el("sample").scrollIntoView({ block: "center" });
      } catch (e) {
        feedback.textContent = e.message;
      }
    };
    el("kind").textContent = "Quyền đã mua · " + plan.name;
    el("explain").textContent =
      "Bạn vẫn có thể tạo và tải thiệp theo quyền mua trước đây.";
    el("benefit").textContent = plan.name;
    el("terms").textContent = "Tệp được tạo trên thiết bị, tổng tối đa 15 MB.";
    el("balance").textContent = "Đã mở khóa · " + plan.name;
    btn.textContent = "Tải thiệp HTML";
    btn.disabled = false;
    el("receipt").hidden = false;
    el("receipt-number").textContent = "Đã thanh toán · " + invoice;
    el("save-access").onclick = () => {
      el("backup-help").open = true;
    };
    el("photo-field").hidden = !plan.photos;
    el("photo-label").textContent =
      "Album tối đa " + plan.photos + " ảnh (JPG, PNG, WebP)";
    el("voice-field").hidden = !plan.voice;
    el("personalize").onsubmit = async (event) => {
      event.preventDefault();
      if (btn.disabled) return;
      btn.disabled = true;
      feedback.textContent = "";
      try {
        const card = content(false);
        if (!card.name || !card.words)
          throw Error("Hãy nhập người nhận và lời chúc.");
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
    };
    el("editor-area").hidden = false;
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
    if (page === "owned" && (!offers.current || query.get("legacy") !== "1"))
      return dashboard(offers);
    if (page === "checkout") return window.BFYCake(get, offers.mode);
    await legacyEditor();
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  if (!page) {
    const plan = query.get("plan");
    try {
      if (["ONE", "FULL", "PACK"].includes(plan))
        sessionStorage.setItem("bfy-service", plan);
    } catch {}
    const section = el("self");
    const price = document.querySelector(".detail [data-template]");
    if (price)
      get("api/offers")
        .then(({ allowed }) => {
          if (allowed && !allowed.includes(price.dataset.template)) {
            price.textContent = "Đang chờ duyệt · Chỉ tạo nháp và xem thử";
            document.querySelector(".detail .fine").textContent =
              "Bạn có thể lưu nháp trong Studio. Mẫu này chưa nhận thanh toán.";
          }
        })
        .catch(() => {});
    if (section)
      get("api/offers")
        .then(({ mode, credits, allowed, packAvailable }) => {
          if (!packAvailable) {
            const pack = section.querySelector('a[href$="?plan=PACK"]');
            if (pack) {
              pack.textContent = "Chưa mở bán";
              pack.removeAttribute("href");
              pack.removeAttribute("aria-label");
            }
          }
          const note = document.createElement("p");
          if (credits.length) {
            const a = document.createElement("a");
            a.href = owned;
            a.className = "service-link";
            a.textContent = "Bạn còn lượt phát hành · Dùng ngay";
            note.append(a);
          } else if (mode !== "production")
            note.textContent =
              mode === "demo"
                ? "Mô phỏng cục bộ · Chỉ dùng dữ liệu mẫu"
                : "SePay Sandbox · Không chuyển tiền thật";
          else if (!allowed.length)
            note.textContent =
              "Các mẫu 3D hiện chỉ cho xem thử. Bạn có thể gửi bánh và thư miễn phí.";
          if (note.textContent) section.querySelector(".plans").before(note);
        })
        .catch(() => {});
    return;
  }
  init().catch((e) => {
    el("error").textContent = e.message;
  });
})();
