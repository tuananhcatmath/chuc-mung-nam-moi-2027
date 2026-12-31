# Chúc mừng năm mới 2027

Trang web chúc mừng năm mới 2027 tĩnh (static HTML/CSS/JS), tải nhanh, chịu tải >200 người truy cập cùng lúc và chạy 100% ở phía trình duyệt.

- **Bản live (Vercel):** https://chuc-mung-nam-moi-2027-nine.vercel.app
- **Link thử cá nhân hóa:** https://chuc-mung-nam-moi-2027-nine.vercel.app/?name=An

## Tính năng
- **Bầu trời pháo hoa tương tác (Click-to-Boom):** Chạm hoặc click vào bất kỳ đâu để bắn pháo hoa kèm âm thanh nhẹ nhàng.
- **Gieo quẻ / rút lì xì 2027:** 116 quẻ bói vui không trùng lặp (Fisher–Yates shuffle bag) kèm số may mắn.
- **Mini-game "Chụp lấy may mắn" (10 giây):** Hứng đồng xu / bao lì xì rơi nhanh để nhận danh hiệu vui.
- **Vòng quay may mắn 8 ô**, **Đo độ hợp 2027**, và **Thả đèn trời ước nguyện** (lưu local, sẵn sàng gắn Supabase qua `supabase-schema.sql`).
- **Chia sẻ cá nhân hóa:** Nhập tên → tạo link `?name=TênCủaBạn` và sao chép gửi bạn bè.
- **Đồng hồ đếm ngược đến giao thừa 2027** (tự động chuyển sang chế độ bắn pháo hoa liên tục khi về 0).

## Cấu trúc file
- `index.html` — Giao diện chính
- `styles.css` — Style tối giản Midnight Navy / Gold / Neon Red
- `app.js` — Pháo hoa Canvas, Web Audio, đồng hồ, mini-game, vòng quay, đèn trời
- `fortunes.js` — 116 quẻ bói tiếng Việt không trùng lặp
- `vercel.json` — Cấu hình deploy & header cache cho Vercel
- `supabase-schema.sql` — Schema RLS tùy chọn cho tường đèn trời & bảng xếp hạng chung
