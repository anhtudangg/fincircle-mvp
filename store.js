// Lớp dữ liệu Hybrid:
// - Nếu đã cấu hình SUPABASE_URL & SUPABASE_ANON_KEY trong config.js -> dùng Supabase Realtime
// - Nếu chưa cấu hình -> tự động dùng LocalStorage để demo mượt không lỗi

const STORAGE_KEY = "fincircle_mvp_state_v1";
const JOINED_KEY = "fincircle_joined_ids_v1";

const SEED_DEALS = [
  {
    id: "deal-1",
    type: "group_buy",
    title: "Mua chung khóa học Growth Marketing (giảm 10% nhóm)",
    desc: "Đang có 3/5 bạn đăng ký cùng lớp tháng 1. Đủ 5 người chốt mã nhóm giảm trực tiếp 10% học phí + chia sẻ note bài giảng.",
    author: "Thảo Nhi",
    badge: "Giảm 10% nhóm",
    savePerPerson: 450000,
    joined: 3,
    max: 5,
    likes: 12,
    isJoinedByMe: false,
    tags: ["khóa học", "marketing", "growth", "voucher", "nhóm"],
  },
  {
    id: "deal-2",
    type: "skill_swap",
    title: "Hướng dẫn Claim bảo hiểm sức khỏe ↔ Khai thuế TNCN",
    desc: "Mình đã claim thành công 4 lần (nội trú & ngoại trú) nên làm hồ sơ rất nhanh. Đổi lấy bạn nào rành quyết toán thuế TNCN cuối năm hướng dẫn lại.",
    author: "Quốc Bảo",
    badge: "Đổi 1-1 tin cậy",
    savePerPerson: 500000,
    joined: 1,
    max: 2,
    likes: 19,
    isJoinedByMe: false,
    tags: ["bảo hiểm", "claim", "thuế", "tncn", "hồ sơ", "đổi kỹ năng"],
  },
  {
    id: "deal-3",
    type: "resource_share",
    title: "Chia sẻ gói Google One 5TB (đang dư 3TB)",
    desc: "Nhà mình chỉ dùng khoảng 1.5TB backup ảnh. Cần tìm thêm 3 bạn thân thiết share chung family slot, tiết kiệm gần 70% chi phí mỗi tháng.",
    author: "Minh Quân",
    badge: "Dư 3TB",
    savePerPerson: 140000,
    joined: 2,
    max: 5,
    likes: 15,
    isJoinedByMe: false,
    tags: ["google drive", "5tb", "dung lượng", "share", "tài nguyên"],
  },
  {
    id: "deal-4",
    type: "group_buy",
    title: "Rủ đăng ký nhóm giải chạy HCMC Night Run 10K",
    desc: "Vé nhóm từ 5 người trở lên được discount 10% + tặng áo team. Bạn nào chạy chill hoặc muốn lấy kỷ niệm thì vào chung nhóm nhé!",
    author: "Lan Anh",
    badge: "Discount 10%",
    savePerPerson: 160000,
    joined: 4,
    max: 6,
    likes: 9,
    isJoinedByMe: false,
    tags: ["giải chạy", "marathon", "voucher", "nhóm", "thể thao"],
  },
  {
    id: "deal-5",
    type: "resource_share",
    title: "Share Quota AI Pro (còn dư ~40% lượt dùng/tháng)",
    desc: "Mình chỉ dùng mạnh vào đầu tháng để làm báo cáo. Bạn nào cần dùng AI làm slide/content cuối tháng thì góp nhẹ chi phí nhé.",
    author: "Tuấn Kiệt",
    badge: "AI Quota dư",
    savePerPerson: 220000,
    joined: 1,
    max: 3,
    likes: 14,
    isJoinedByMe: false,
    tags: ["ai", "quota", "share", "tiết kiệm", "tài nguyên"],
  },
  {
    id: "deal-6",
    type: "group_buy",
    title: "Gom đơn Shopee combo phụ kiện chạy bộ / văn phòng",
    desc: "Đang thiếu 180k để áp mã freeship & voucher giảm sâu 15% gian hàng Mall. Bạn nào cần tất chạy, bình nước hoặc giá đỡ laptop gửi link nhé.",
    author: "Hà My",
    badge: "Voucher Mall 15%",
    savePerPerson: 120000,
    joined: 2,
    max: 4,
    likes: 7,
    isJoinedByMe: false,
    tags: ["shopee", "mua chung", "voucher", "freeship"],
  },
];

function getJoinedSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem(JOINED_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function saveJoinedSet(set) {
  try {
    localStorage.setItem(JOINED_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

function cloneSeed() {
  return {
    deals: SEED_DEALS.map((d) => ({ ...d })),
  };
}

function fromRow(row, joinedSet) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    desc: row.description,
    author: row.author,
    badge: row.badge || "",
    savePerPerson: Number(row.save_per_person || 0),
    joined: Number(row.joined || 0),
    max: Number(row.max_slots || 4),
    likes: Number(row.likes || 0),
    tags: Array.isArray(row.tags) ? row.tags : [],
    isJoinedByMe: joinedSet.has(row.id),
  };
}

const cfg = window.FINCIRCLE_CONFIG || {};
const hasSupabaseConfig =
  Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) &&
  Boolean(window.supabase && typeof window.supabase.createClient === "function");

const sb = hasSupabaseConfig
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

const FinStore = {
  isRealtime() {
    return Boolean(sb);
  },

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneSeed();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.deals) || parsed.deals.length === 0) {
        return cloneSeed();
      }
      return parsed;
    } catch {
      return cloneSeed();
    }
  },

  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  },

  reset() {
    const fresh = cloneSeed();
    this.save(fresh);
    saveJoinedSet(new Set());
    return fresh;
  },

  async fetchDeals() {
    if (!sb) return this.load().deals;
    const { data, error } = await sb
      .from("deals")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    const joinedSet = getJoinedSet();
    return (data || []).map((row) => fromRow(row, joinedSet));
  },

  async addDeal(deal) {
    const joinedSet = getJoinedSet();
    joinedSet.add(deal.id);
    saveJoinedSet(joinedSet);

    if (!sb) return;
    const { error } = await sb.from("deals").insert({
      id: deal.id,
      type: deal.type,
      title: deal.title,
      description: deal.desc,
      author: deal.author,
      badge: deal.badge || "",
      save_per_person: deal.savePerPerson,
      joined: deal.joined,
      max_slots: deal.max,
      likes: deal.likes,
      tags: deal.tags || [],
    });
    if (error) throw error;
  },

  async updateDealCounts(deal) {
    const joinedSet = getJoinedSet();
    if (deal.isJoinedByMe) joinedSet.add(deal.id);
    else joinedSet.delete(deal.id);
    saveJoinedSet(joinedSet);

    if (!sb) return;
    const { error } = await sb
      .from("deals")
      .update({ joined: deal.joined, likes: deal.likes })
      .eq("id", deal.id);
    if (error) throw error;
  },

  async addFeedback(feedback) {
    try {
      const list = JSON.parse(localStorage.getItem("sedi2_feedbacks_v1") || "[]");
      list.unshift(feedback);
      localStorage.setItem("sedi2_feedbacks_v1", JSON.stringify(list));
    } catch {
      // ignore
    }

    if (!sb) return;
    const { error } = await sb.from("feedbacks").insert({
      id: feedback.id,
      category: feedback.category,
      message: feedback.message,
      contact: feedback.contact || "",
      page_url: feedback.pageUrl || "",
    });
    if (error) throw error;
  },

  subscribeRealtime(onChange) {
    if (!sb) return null;
    return sb
      .channel("fincircle-deals-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "deals" },
        () => onChange()
      )
      .subscribe();
  },
};

window.FinStore = FinStore;
