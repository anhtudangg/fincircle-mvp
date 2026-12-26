# AGENTS.md — Onboarding Note

## About
**SeDi2 (Se Đi Chu — Share = Save)** — Demo **AI Tài chính cá nhân & Vòng tròn tối ưu chi phí / tài nguyên** cho Coding Camp #4 (*Vibe Xong Xài Được cho Growth Marketers*).

## How to run & check
- Chạy static server trong `fincircle-mvp/` (ví dụ `python -m http.server 3000` hoặc mở `index.html`).
- Kiểm tra luồng chính: lọc kèo → bấm Tham gia/Ghép kèo → tạo AI Tips & copy → đăng kèo mới → mở modal QR → reload xác nhận LocalStorage.

## Rules
- Giữ code gọn nhẹ, không thêm thư viện/framework nặng.
- Không đặt API key/secret vào mã nguồn.
- Tách logic lưu trữ dữ liệu trong `store.js` để dễ cắm Supabase sau buổi camp.
- Giao diện 100% tiếng Việt tự nhiên, dễ nhìn khi trình chiếu trên sân khấu.
