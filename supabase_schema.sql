-- Chạy đoạn SQL này trong Supabase -> SQL Editor -> New query -> Run
-- Tạo 1 bảng duy nhất cho FinCircle MVP kèm RLS & Realtime

create table if not exists public.deals (
  id text primary key,
  type text not null check (type in ('group_buy', 'skill_swap', 'resource_share')),
  title text not null,
  description text not null,
  author text not null,
  badge text default '',
  save_per_person integer not null default 0,
  joined integer not null default 1,
  max_slots integer not null default 4,
  likes integer not null default 0,
  tags text[] default '{}',
  created_at timestamptz not null default now()
);

-- Bật Row Level Security (RLS)
alter table public.deals enable row level security;

-- Cấp quyền truy cập bảng cho role anon/authenticated (bắt buộc trên Postgres/Supabase)
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.deals to anon, authenticated;

-- Policy cho bản demo sự kiện (chỉ dùng anon key ở frontend, không dùng service_role!)
drop policy if exists "Allow public read deals" on public.deals;
create policy "Allow public read deals"
  on public.deals for select
  using (true);

drop policy if exists "Allow public insert deals" on public.deals;
create policy "Allow public insert deals"
  on public.deals for insert
  with check (true);

drop policy if exists "Allow public update deals" on public.deals;
create policy "Allow public update deals"
  on public.deals for update
  using (true)
  with check (true);

-- Bật Realtime cho bảng deals để màn hình sân khấu cập nhật ngay khi khán giả quét QR
do $$
begin
  alter publication supabase_realtime add table public.deals;
exception
  when duplicate_object then null;
end $$;

-- Seed 6 kèo mẫu (chỉ chèn nếu chưa tồn tại)
insert into public.deals (id, type, title, description, author, badge, save_per_person, joined, max_slots, likes, tags)
values
  ('deal-1', 'group_buy', 'Mua chung khóa học Growth Marketing (giảm 10% nhóm)', 'Đang có 3/5 bạn đăng ký cùng lớp tháng 1. Đủ 5 người chốt mã nhóm giảm trực tiếp 10% học phí + chia sẻ note bài giảng.', 'Thảo Nhi', 'Giảm 10% nhóm', 450000, 3, 5, 12, array['khóa học','marketing','growth','voucher','nhóm']),
  ('deal-2', 'skill_swap', 'Hướng dẫn Claim bảo hiểm sức khỏe ↔ Khai thuế TNCN', 'Mình đã claim thành công 4 lần (nội trú & ngoại trú) nên làm hồ sơ rất nhanh. Đổi lấy bạn nào rành quyết toán thuế TNCN cuối năm hướng dẫn lại.', 'Quốc Bảo', 'Đổi 1-1 tin cậy', 500000, 1, 2, 19, array['bảo hiểm','claim','thuế','tncn','hồ sơ','đổi kỹ năng']),
  ('deal-3', 'resource_share', 'Chia sẻ gói Google One 5TB (đang dư 3TB)', 'Nhà mình chỉ dùng khoảng 1.5TB backup ảnh. Cần tìm thêm 3 bạn thân thiết share chung family slot, tiết kiệm gần 70% chi phí mỗi tháng.', 'Minh Quân', 'Dư 3TB', 140000, 2, 5, 15, array['google drive','5tb','dung lượng','share','tài nguyên']),
  ('deal-4', 'group_buy', 'Rủ đăng ký nhóm giải chạy HCMC Night Run 10K', 'Vé nhóm từ 5 người trở lên được discount 10% + tặng áo team. Bạn nào chạy chill hoặc muốn lấy kỷ niệm thì vào chung nhóm nhé!', 'Lan Anh', 'Discount 10%', 160000, 4, 6, 9, array['giải chạy','marathon','voucher','nhóm','thể thao']),
  ('deal-5', 'resource_share', 'Share Quota AI Pro (còn dư ~40% lượt dùng/tháng)', 'Mình chỉ dùng mạnh vào đầu tháng để làm báo cáo. Bạn nào cần dùng AI làm slide/content cuối tháng thì góp nhẹ chi phí nhé.', 'Tuấn Kiệt', 'AI Quota dư', 220000, 1, 3, 14, array['ai','quota','share','tiết kiệm','tài nguyên']),
  ('deal-6', 'group_buy', 'Gom đơn Shopee combo phụ kiện chạy bộ / văn phòng', 'Đang thiếu 180k để áp mã freeship & voucher giảm sâu 15% gian hàng Mall. Bạn nào cần tất chạy, bình nước hoặc giá đỡ laptop gửi link nhé.', 'Hà My', 'Voucher Mall 15%', 120000, 2, 4, 7, array['shopee','mua chung','voucher','freeship'])
on conflict (id) do nothing;

-- Bảng lưu Báo lỗi / Đề xuất / Yêu cầu hỗ trợ từ widget góc dưới phải
create table if not exists public.feedbacks (
  id text primary key,
  category text not null check (category in ('bug', 'suggestion', 'support')),
  message text not null,
  contact text default '',
  page_url text default '',
  created_at timestamptz not null default now()
);

alter table public.feedbacks enable row level security;

drop policy if exists "Allow public insert feedbacks" on public.feedbacks;
create policy "Allow public insert feedbacks"
  on public.feedbacks for insert
  with check (true);

drop policy if exists "Allow public read feedbacks" on public.feedbacks;
create policy "Allow public read feedbacks"
  on public.feedbacks for select
  using (true);

grant select, insert on table public.feedbacks to anon, authenticated;
