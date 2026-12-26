(() => {
  const TYPE_META = {
    group_buy: { label: "🛒 Mua chung", className: "type-group_buy", cta: "Tham gia nhóm" },
    skill_swap: { label: "🤝 Đổi kỹ năng", className: "type-skill_swap", cta: "Nhận kèo đổi" },
    resource_share: { label: "☁️ Share tài nguyên", className: "type-resource_share", cta: "Đăng ký slot" },
  };

  let state = FinStore.load();
  let currentFilter = "all";
  let searchQuery = "";
  let lastTipsText = "";

  const $ = (id) => document.getElementById(id);

  function formatVND(num) {
    return Number(num || 0).toLocaleString("vi-VN") + "đ";
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function showToast(msg) {
    const toast = $("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add("hidden"), 2200);
  }

  function renderKPIs() {
    const totalSavings = state.deals.reduce((sum, d) => sum + d.joined * d.savePerPerson, 0);
    const totalJoins = state.deals.reduce((sum, d) => sum + d.joined, 0);
    $("kpiSavings").textContent = formatVND(totalSavings);
    $("kpiDeals").textContent = state.deals.length;
    $("kpiJoins").textContent = totalJoins;
  }

  function renderDeals() {
    const grid = $("dealGrid");
    const empty = $("emptyState");
    const q = searchQuery.trim().toLowerCase();

    const filtered = state.deals.filter((d) => {
      const matchType = currentFilter === "all" || d.type === currentFilter;
      const haystack = `${d.title} ${d.desc} ${d.author} ${(d.tags || []).join(" ")}`.toLowerCase();
      const matchSearch = !q || haystack.includes(q);
      return matchType && matchSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }

    empty.classList.add("hidden");
    grid.innerHTML = filtered
      .map((deal) => {
        const meta = TYPE_META[deal.type] || TYPE_META.group_buy;
        const pct = Math.min(100, Math.round((deal.joined / deal.max) * 100));
        const isFull = deal.joined >= deal.max;
        const btnLabel = deal.isJoinedByMe
          ? "✓ Đã tham gia"
          : isFull
          ? "Đã đủ slot"
          : meta.cta;
        const btnClass = deal.isJoinedByMe ? "btn btn-sm btn-joined" : "btn btn-sm btn-primary";
        const disabled = isFull && !deal.isJoinedByMe ? "disabled" : "";

        return `
          <article class="deal-card glass-card">
            <div class="deal-top">
              <span class="type-tag ${meta.className}">${meta.label}</span>
              ${deal.badge ? `<span class="deal-badge">${escapeHTML(deal.badge)}</span>` : ""}
            </div>
            <h3 class="deal-title">${escapeHTML(deal.title)}</h3>
            <p class="deal-desc">${escapeHTML(deal.desc)}</p>
            <div class="deal-stats">
              <div class="deal-stats-row">
                <span>Tiết kiệm ~ <strong class="save-highlight">${formatVND(deal.savePerPerson)}</strong> / người</span>
                <span><strong>${deal.joined}/${deal.max}</strong> suất</span>
              </div>
              <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
            </div>
            <div class="deal-footer">
              <div class="deal-author">Bởi <strong>${escapeHTML(deal.author)}</strong></div>
              <div class="deal-actions">
                <button type="button" class="like-btn" data-action="like" data-id="${escapeHTML(deal.id)}">
                  ❤️ ${deal.likes}
                </button>
                <button type="button" class="${btnClass}" data-action="join" data-id="${escapeHTML(deal.id)}" ${disabled}>
                  ${btnLabel}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderAll() {
    renderKPIs();
    renderDeals();
  }

  // Toggle join slot
  async function handleJoin(id) {
    const deal = state.deals.find((d) => d.id === id);
    if (!deal) return;

    if (deal.isJoinedByMe) {
      deal.isJoinedByMe = false;
      deal.joined = Math.max(0, deal.joined - 1);
      showToast("Đã rời khỏi kèo.");
    } else {
      if (deal.joined >= deal.max) {
        showToast("Kèo này đã đủ suất rồi!");
        return;
      }
      deal.isJoinedByMe = true;
      deal.joined += 1;
      showToast(`Đã tham gia! Tiết kiệm ước tính ${formatVND(deal.savePerPerson)}`);
    }
    FinStore.save(state);
    renderAll();
    try {
      await FinStore.updateDealCounts(deal);
    } catch {
      showToast("Chưa đồng bộ được Supabase, đã lưu tạm cục bộ.");
    }
  }

  async function handleLike(id) {
    const deal = state.deals.find((d) => d.id === id);
    if (!deal) return;
    deal.likes += 1;
    FinStore.save(state);
    renderDeals();
    try {
      await FinStore.updateDealCounts(deal);
    } catch {
      // keep optimistic UI
    }
  }

  // AI Smart Tips Generator (local rule-based engine, 0 API cost)
  function generateAITips(rawInput) {
    const text = rawInput.trim().toLowerCase();
    if (!text) {
      showToast("Hãy nhập nhu cầu hoặc bấm 1 gợi ý nhanh nhé!");
      return;
    }

    let title = "Bản Tips Tối Ưu Tài Chính Cá Nhân";
    let savingEstimate = "Tiết kiệm ước tính: 150.000đ – 500.000đ";
    let tips = [
      "Ưu tiên hỏi trong vòng tròn 10–30 bạn thân thiết trước để tiết kiệm thời gian kiểm chứng độ uy tín.",
      "Gộp nhu cầu mua chung (voucher nhóm thường giảm 10–15%) thay vì mua lẻ từng cá nhân.",
      "Liệt kê 1 tài nguyên hoặc kỹ năng bạn đang dư để đổi ngang giá (barter) với người lân cận.",
    ];
    let keywords = [];

    if (text.includes("chạy") || text.includes("marathon") || text.includes("run")) {
      title = "Tips Săn Deal Nhóm Giải Chạy";
      savingEstimate = "Tiết kiệm ước tính: 160.000đ – 300.000đ / BIB";
      tips = [
        "Gom tối thiểu 5 bạn cùng đăng ký để mở khóa discount nhóm 10% (nhiều giải có thêm quà team).",
        "Chia sẻ chung phí vận chuyển race-kit hoặc gom đồ chạy (tất, gel, bình nước) trên Shopee Mall.",
        "Gửi link kèo trực tiếp vào nhóm CLB chạy — tỷ lệ chốt nhóm nhanh gấp 3 lần tìm người lạ.",
      ];
      keywords = ["giải chạy", "marathon", "shopee"];
    } else if (text.includes("bảo hiểm") || text.includes("claim") || text.includes("thuế")) {
      title = "Tips Đổi Kỹ Năng: Claim Bảo Hiểm ↔ Khai Thuế";
      savingEstimate = "Tiết kiệm ước tính: 500.000đ phí dịch vụ + 3 giờ làm thủ tục";
      tips = [
        "Hỏi người đã từng claim đúng loại bảo hiểm bạn dùng để tránh bị trả hồ sơ vì thiếu hóa đơn/chứng từ.",
        "Đổi lại thế mạnh của bạn (như khai thuế TNCN, review CV, làm slide) — cả hai cùng có lợi mà không tốn tiền mặt.",
        "Với tư vấn viên/seller: đây là nhóm khách đã được bạn bè giới thiệu sẵn (warm lead), giảm mạnh chi phí tư vấn.",
      ];
      keywords = ["bảo hiểm", "claim", "thuế", "tncn"];
    } else if (text.includes("drive") || text.includes("5tb") || text.includes("dung lượng") || text.includes("cloud")) {
      title = "Tips Tối Ưu Tài Nguyên Dư Dôi (Google Drive / Cloud)";
      savingEstimate = "Tiết kiệm ước tính: 140.000đ / tháng (~1.680.000đ / năm)";
      tips = [
        "Kiểm tra lại dung lượng thực dùng: nếu gói 5TB mới dùng dưới 2TB, hãy mở thêm 3–4 suất family cho bạn thân.",
        "Gom thanh toán 6–12 tháng/lần trong nhóm bạn để tránh lắt nhắt và luôn giữ giá ưu đãi.",
        "Dùng chung nhóm tin cậy giúp giữ quyền riêng tư tốt hơn (mỗi người vẫn có vùng lưu trữ riêng).",
      ];
      keywords = ["google drive", "5tb", "dung lượng", "share"];
    } else if (text.includes("khóa học") || text.includes("học") || text.includes("shopee") || text.includes("voucher") || text.includes("mua")) {
      title = "Tips Gom Nhóm Mua Chung (Khóa Học & Shopee)";
      savingEstimate = "Tiết kiệm ước tính: 120.000đ – 450.000đ / lần mua";
      tips = [
        "Khóa học & workshop thường có gói nhóm giảm 10–20% — hãy rủ đồng nghiệp cùng nhu cầu đăng ký chung.",
        "Gom đơn Shopee Mall để chạm ngưỡng voucher lớn & freeship, tránh mua lẻ chịu phí ship lặp lại.",
        "Trao đổi note bài giảng / template sau khóa học để tối đa giá trị kiến thức cho cả nhóm.",
      ];
      keywords = ["khóa học", "marketing", "shopee", "voucher", "mua chung"];
    } else if (text.includes("ai") || text.includes("quota") || text.includes("gpt") || text.includes("claude")) {
      title = "Tips Chia Sẻ Quota AI Đỡ Lãng Phí";
      savingEstimate = "Tiết kiệm ước tính: 220.000đ / tháng";
      tips = [
        "Nếu chỉ dùng mạnh vài ngày/tuần, hãy share slot với bạn làm lệch lịch (VD: người làm báo cáo đầu tháng, người làm content cuối tháng).",
        "Ghi chú rõ quy tắc dùng (chọn model nhẹ cho tác vụ nhanh) để cả nhóm không bị hết quota sớm.",
        "Kết hợp AI tips nội bộ: lưu lại các prompt hiệu quả nhất để tái sử dụng cho cả vòng tròn bạn bè.",
      ];
      keywords = ["ai", "quota", "share"];
    }

    const matched = state.deals.filter((d) => {
      const hay = `${d.title} ${d.desc} ${(d.tags || []).join(" ")}`.toLowerCase();
      if (keywords.length > 0) return keywords.some((k) => hay.includes(k));
      return text.split(/\s+/).some((w) => w.length > 2 && hay.includes(w));
    });

    $("aiResultTitle").textContent = title;
    $("aiResultSaving").textContent = savingEstimate;
    $("aiTipsList").innerHTML = tips.map((t) => `<li>${escapeHTML(t)}</li>`).join("");

    const matchedWrap = $("aiMatchedWrap");
    const matchedCards = $("aiMatchedCards");
    if (matched.length > 0) {
      matchedWrap.classList.remove("hidden");
      matchedCards.innerHTML = matched
        .slice(0, 3)
        .map(
          (d) => `
          <div class="matched-item">
            <div>
              <div class="matched-item-title">${escapeHTML(d.title)}</div>
              <div class="matched-item-meta">Tiết kiệm ~${formatVND(d.savePerPerson)} • ${d.joined}/${d.max} suất</div>
            </div>
            <button type="button" class="btn btn-sm ${d.isJoinedByMe ? "btn-joined" : "btn-glass"}" data-action="join" data-id="${escapeHTML(d.id)}">
              ${d.isJoinedByMe ? "✓ Đã vào" : "Vào ngay"}
            </button>
          </div>
        `
        )
        .join("");
    } else {
      matchedWrap.classList.add("hidden");
      matchedCards.innerHTML = "";
    }

    lastTipsText = `[SeDi2 — Share = Save | AI Tips]\n${title}\n${savingEstimate}\n` + tips.map((t) => `- ${t}`).join("\n");
    $("aiResult").classList.remove("hidden");
  }

  // Modal helpers
  function openModal(id) {
    $(id).classList.remove("hidden");
  }
  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  function openQRModal() {
    const url = window.location.href;
    $("qrUrlText").textContent = url;
    $("qrImage").src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&data=${encodeURIComponent(url)}`;
    openModal("modalQR");
  }

  // Event listeners
  $("dealGrid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "join") handleJoin(id);
    if (action === "like") handleLike(id);
  });

  $("aiMatchedCards").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action='join']");
    if (!btn) return;
    handleJoin(btn.dataset.id);
    generateAITips($("aiInput").value || "bảo hiểm");
  });

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      currentFilter = pill.dataset.filter;
      renderDeals();
    });
  });

  $("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderDeals();
  });

  document.querySelectorAll(".view-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".view-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const view = tab.dataset.view;
      $("viewFeed").classList.toggle("hidden", view !== "feed");
      $("viewValue").classList.toggle("hidden", view !== "value");
    });
  });

  $("aiForm").addEventListener("submit", (e) => {
    e.preventDefault();
    generateAITips($("aiInput").value);
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      $("aiInput").value = chip.dataset.prompt;
      generateAITips(chip.dataset.prompt);
    });
  });

  $("btnCopyTips").addEventListener("click", async () => {
    if (!lastTipsText) return;
    try {
      await navigator.clipboard.writeText(lastTipsText);
      showToast("Đã copy bản Tips! Sẵn sàng gửi vào nhóm bạn.");
    } catch {
      showToast("Không thể copy tự động trên trình duyệt này.");
    }
  });

  $("btnOpenPost").addEventListener("click", () => openModal("modalPost"));
  $("btnOpenQR").addEventListener("click", openQRModal);
  $("btnSupportFab").addEventListener("click", () => openModal("modalSupport"));

  $("supportForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const catEl = document.querySelector('input[name="supportCategory"]:checked');
    const feedback = {
      id: "fb-" + Date.now(),
      category: catEl ? catEl.value : "support",
      message: $("supportMessage").value.trim(),
      contact: $("supportContact").value.trim(),
      pageUrl: window.location.href,
    };
    if (!feedback.message) return;

    try {
      await FinStore.addFeedback(feedback);
      showToast(
        FinStore.isRealtime()
          ? "Cảm ơn bạn! Đã gửi phản hồi về tổng đài SeDi=2."
          : "Đã ghi nhận phản hồi (lưu tạm cục bộ)."
      );
    } catch {
      showToast("Đã lưu tạm phản hồi trên máy của bạn.");
    }
    e.target.reset();
    closeModal("modalSupport");
  });

  $("btnReset").addEventListener("click", () => {
    state = FinStore.reset();
    $("aiResult").classList.add("hidden");
    showToast("Đã đặt lại dữ liệu mẫu!");
    renderAll();
  });

  $("btnCopyUrl").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Đã copy link demo!");
    } catch {
      showToast("Bạn có thể copy link trên thanh địa chỉ nhé.");
    }
  });

  document.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.dataset.close));
  });

  $("postForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const newDeal = {
      id: "deal-" + Date.now(),
      type: $("postType").value,
      title: $("postTitle").value.trim(),
      desc: $("postDesc").value.trim(),
      author: $("postAuthor").value.trim(),
      savePerPerson: Math.max(0, Number($("postSave").value) || 0),
      joined: 1,
      max: Math.max(1, Number($("postMax").value) || 2),
      badge: $("postBadge").value.trim(),
      likes: 1,
      isJoinedByMe: true,
      tags: $("postTitle").value.toLowerCase().split(/\s+/),
    };
    state.deals.unshift(newDeal);
    FinStore.save(state);
    e.target.reset();
    closeModal("modalPost");
    currentFilter = "all";
    document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p.dataset.filter === "all"));
    renderAll();
    try {
      await FinStore.addDeal(newDeal);
      showToast(FinStore.isRealtime() ? "Đã đăng & đồng bộ Realtime!" : "Đã đăng kèo mới lên vòng tròn bạn bè!");
    } catch {
      showToast("Đã lưu tạm cục bộ (lỗi kết nối Supabase).");
    }
  });

  // Init & Realtime sync
  async function syncFromRemote() {
    if (!FinStore.isRealtime()) {
      $("dbStatus").textContent = "Chế độ Local Demo (LocalStorage)";
      return;
    }
    try {
      const deals = await FinStore.fetchDeals();
      state = { deals };
      FinStore.save(state);
      $("dbStatus").textContent = "🟢 Realtime: Supabase Connected";
      renderAll();
    } catch {
      $("dbStatus").textContent = "⚠️ Lỗi Supabase (đang dùng LocalStorage)";
    }
  }

  renderAll();
  syncFromRemote();
  FinStore.subscribeRealtime(syncFromRemote);
})();
