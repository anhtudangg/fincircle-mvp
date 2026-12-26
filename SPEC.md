# SPEC.md — SeDi2 (Share = Save | Trao đi là nhận lại)

## 1. Goal
Xây dựng web app **SeDi2 (Se Đi Chu — Share/Save Đi You)** giúp nhóm bạn thân thiết (vòng tròn tin cậy) tối ưu chi phí, thời gian và tài nguyên dư dôi theo triết lý **Share = Save (trao đi là nhận lại, tích phước cộng đồng)** thông qua 3 cơ chế: **Rủ mua chung (lấy discount nhóm)**, **Đổi kỹ năng/kinh nghiệm (claim bảo hiểm ↔ khai thuế)**, và **Chia sẻ tài nguyên dư (Google Drive 5TB, AI quota)** — kèm **AI Tips** tự động gợi ý kèo & bản tóm tắt tiết kiệm.

## 2. Users
- **User (thành viên nhóm bạn):** Tiết kiệm chi phí, thời gian và tận dụng tài nguyên đang bỏ phí.
- **Seller / Tư vấn viên:** Tiếp cận nhóm lead đã được xác thực qua quan hệ bạn bè (giảm chi phí marketing & qualify lead).
- **Host / Presenter:** Mở bản demo live trên sân khấu, cho khán giả quét QR vào trải nghiệm trên điện thoại và đăng kèo thử.

## 3. Version 1 Must-Haves
1. **Feed 3 loại kèo + Tham gia nhanh:** Lọc theo `Mua chung`, `Đổi kỹ năng`, `Share tài nguyên`. Bấm tham gia slot / nhận kèo ghép sẽ cập nhật tức thì & cộng dồn tổng tiền tiết kiệm.
2. **AI Tips & Smart Matcher:** Nhập 1 nhu cầu ngắn (ví dụ: *"giải chạy"*, *"bảo hiểm"*, *"thuế"*, *"google drive"*, *"khóa học"*) → tạo ngay **1 bản tips tiết kiệm có thể copy** + gợi ý kèo phù hợp nhất trong vòng tròn bạn bè.
3. **Đăng kèo mới & Góc nhìn 3 bên + QR:** Form tạo kèo nhanh lưu vào LocalStorage; khu vực trình bày lợi ích 3 bên (*User – Seller – Cộng đồng*) để thuyết trình; popup **QR Code** trỏ đúng `window.location.href` để deploy Vercel xong là quét được ngay.

## 4. Limits & Tech Stack
- Static Web App thuần (`index.html`, `styles.css`, `store.js`, `app.js`) — **zero-config Vercel**.
- Dữ liệu: **LocalStorage + Seed Mock Data** (tách lớp trong `store.js` để dễ nâng cấp lên Supabase 1 bảng sau này).
- UI: Dark Glassmorphism (`#0A0F1F`), nhấn Emerald (`#10B981`) cho tiết kiệm + Amber (`#F59E0B`) & Cyan (`#22D3EE`), bo góc `16px`, mobile-first.
- Không chứa API key / secret trong code.

## 5. Done When
- Mở trên desktop & mobile: lọc 3 loại kèo, bấm tham gia slot (tiết kiệm tổng tăng), chạy AI Tips matcher + copy tips, đăng kèo mới, reload vẫn giữ dữ liệu, mở QR hiển thị đúng link, 0 lỗi console.
- Sẵn sàng đẩy lên GitHub & deploy Vercel.
