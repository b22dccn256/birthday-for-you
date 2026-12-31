// Loaded only in the hosted edition of Studio.
window.BFYPublish = (() => {
  const el = (id) => document.getElementById(id);
  const money = (p) => p.toLocaleString("vi-VN") + " ₫";
  const events = new Set();
  async function request(path, body) {
    const r = await fetch("/api/" + path, {
      cache: "no-store",
      ...(body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {}),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok)
      throw Error(
        data.error ||
          "Không thể xử lý thiệp. Kiểm tra lại kết nối hoặc giảm dung lượng ảnh.",
      );
    return data;
  }
  const session = request("offers").then(
    () => true,
    () => false,
  );
  async function track(action) {
    if (events.has(action) || !(await session)) return;
    events.add(action);
    request("event", { action }).catch(() => {});
  }
  let sending = false;
  async function review(input, valid, flush) {
    const btn = el("confirm-export");
    await session;
    const {
      plans,
      credits,
      allowed,
      packAvailable,
      mode,
      latest,
      emailEnabled,
    } = await request("offers");
    if (!valid()) return;
    track("preview");
    const box = document.createElement("div");
    box.id = "send-options";
    box.innerHTML = `<h3>Phát hành thiệp</h3>
     <p id="server-mode"></p>
     <label>Gói gửi thiệp<select id="service"></select></label>
     <p id="features"></p>
     <label id="schedule-field">Hẹn giờ mở · giờ trên máy của bạn (tùy chọn)<input type="datetime-local" id="schedule"></label>
     <p id="recent" hidden>Bạn có đơn đang chờ. <a target="_blank" rel="noopener" href="/my-templates/">Kiểm tra trước khi tạo đơn mới</a>.</p>
     <p id="phone-tip">Thanh toán trên cùng điện thoại? Lưu ảnh mã QR thanh toán từ SePay rồi chọn ảnh đó trong ứng dụng ngân hàng nếu được hỗ trợ.</p>
     <a id="bind-email" href="/my-templates/#email-help" target="_blank" rel="noopener">Liên kết email để tìm lại thiệp</a>
     <details><summary>Lưu mã khôi phục trước khi chuyển sang SePay</summary>
     <p>Dùng một lần để chuyển quyền sang trình duyệt khác. Tạo mã mới sẽ hủy mã trước.</p>
     <button id="make-key" type="button">Tạo mã khôi phục</button>
     <input id="key-result" aria-label="Mã khôi phục" readonly hidden></details>
     <p>Bản gửi đi được lưu trên máy chủ khi tạo đơn. Đơn chờ được dọn sau 24 giờ. Mỗi lượt tạo một thiệp cố định. Xem <a href="/shop/#policies" target="_blank" rel="noopener">chính sách và hoàn tiền</a>.</p>
     <label class="permission"><input type="checkbox" id="publish-consent"> Tôi có quyền chia sẻ nội dung này và đồng ý lưu trên máy chủ trong thời hạn đã chọn.</label>
     <p id="submit-status" role="status"></p>`;
    btn.before(box);
    const status = el("submit-status");
    el("recent").hidden = !latest;
    el("bind-email").hidden = !emailEnabled;
    el("make-key").onclick = async () => {
      try {
        const { code } = await request("backup", {});
        const out = el("key-result");
        out.value = code;
        out.hidden = false;
        out.select();
      } catch (e) {
        status.textContent = e.message;
      }
    };
    const card = input.card,
      key = card.theme + "@" + (card.themeVersion || 1);
    const select = el("service"),
      schedule = el("schedule");
    const choices = [
      ...credits.map((c) => ({
        plan: c.plan,
        use: c.invoice,
        remaining: c.remaining,
      })),
      ...plans
        .filter((p) => p.price && (p.id !== "PACK" || packAvailable))
        .map((plan) => ({ plan })),
    ];
    for (const { plan, use, remaining } of choices) {
      const label = use
        ? "Dùng lượt có sẵn · còn " + remaining
        : money(plan.price);
      select.add(new Option(plan.name + " · " + label, use || plan.id));
    }
    if (!credits.length) {
      let pick;
      try {
        pick = sessionStorage.getItem("bfy-service");
      } catch {}
      select.value = choices.some(({ plan }) => plan.id === pick)
        ? pick
        : "FULL";
    }
    const current = () => choices[select.selectedIndex];
    let nonce;
    el("server-mode").textContent =
      mode === "production"
        ? ""
        : mode === "demo"
          ? "Mô phỏng · Không chuyển tiền thật"
          : "SePay Sandbox · Không chuyển tiền thật";
    function update() {
      nonce = crypto.randomUUID();
      const { plan, use } = current();
      el("schedule-field").hidden = !plan.download;
      el("phone-tip").hidden = !!use || mode !== "production";
      el("features").textContent =
        (plan.uses === 3 && !use
          ? "Dùng 1 lượt ngay, 2 lượt còn lại trong 12 tháng. "
          : "") +
        (plan.download
          ? "Link và QR 1 năm từ khi phát hành · 12 ảnh · Lời thoại · Tải HTML · Không logo"
          : "Link và QR 30 ngày · Tối đa 6 ảnh · Không lời thoại");
      const problem =
        allowed && !allowed.includes(key)
          ? "Mẫu đang chờ xác nhận quyền thương mại. Bạn vẫn có thể lưu nháp."
          : card.memories.length > plan.photos
            ? "Gói này chỉ nhận tối đa " + plan.photos + " ảnh."
            : card.voice && !plan.voice
              ? "Lời thoại cần gói Trọn vẹn."
              : card.links?.length
                ? "Hãy bỏ liên kết ngoài trước khi phát hành."
                : "";
      status.textContent = problem;
      btn.textContent = use
        ? "Dùng 1 lượt và tạo link"
        : (mode === "demo" ? "Thử thanh toán" : "Thanh toán SePay") +
          " · " +
          money(plan.price);
      btn.disabled = !!problem || sending;
    }
    select.onchange = schedule.onchange = update;
    update();
    btn.onclick = async () => {
      if (!valid() || sending) return;
      if (!el("publish-consent").checked) {
        status.textContent = "Vui lòng xác nhận quyền chia sẻ.";
        el("publish-consent").focus();
        return;
      }
      const { plan, use } = current();
      const scheduled =
        plan.download && schedule.value
          ? new Date(schedule.value).getTime()
          : 0;
      if (scheduled && scheduled <= Date.now()) {
        status.textContent = "Hãy chọn thời gian trong tương lai.";
        return;
      }
      btn.disabled = sending = select.disabled = schedule.disabled = true;
      el("optimize").disabled = true;
      status.textContent = "Đang kiểm tra nội dung và lưu thiệp…";
      try {
        await flush();
        if (!valid()) throw Error("Hãy mở lại màn hình phát hành.");
        const order = await request("checkout", {
          input,
          tier: plan.id,
          expected: use ? 0 : plan.price,
          use,
          request: nonce,
          scheduled,
          consent: true,
        });
        try {
          sessionStorage.removeItem("bfy-service");
        } catch {}
        if (order.id) {
          location.assign("/my-templates/");
          return;
        }
        const form = document.createElement("form");
        form.method = "POST";
        form.action = order.action;
        for (const [name, value] of Object.entries(order.fields)) {
          const field = document.createElement("input");
          field.type = "hidden";
          field.name = name;
          field.value = value;
          form.append(field);
        }
        document.body.append(form);
        form.submit();
      } catch (e) {
        status.textContent = e.message;
        btn.disabled =
          sending =
          select.disabled =
          schedule.disabled =
          el("optimize").disabled =
            false;
      }
    };
  }
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && sending) location.replace("/my-templates/");
  });
  return { track, review };
})();
