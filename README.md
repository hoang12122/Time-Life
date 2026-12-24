# Nhịp ngày V6.0.1 · Time-Life

> Good for you, Manage time, Good for live

Xem [CHANGELOG.md](CHANGELOG.md) và [RELEASE_WORKFLOW.md](RELEASE_WORKFLOW.md) để theo dõi các phiên bản và quy trình cập nhật.

Ứng dụng quản lý thời gian cá nhân, học tập và công việc doanh nghiệp bằng tiếng Việt. Giao diện web responsive, hỗ trợ cài đặt PWA trên PC, Android và iOS.

## Chức năng

- Lịch 7 ngày, checklist, nhiệm vụ, môn học, đồng hồ tập trung.
- Kết nối bảng tính Excel Online / OneDrive hoặc Google Sheets theo mẫu PMS V2.0; chỉ đọc mặc định, ghi khi người dùng cho phép.
- Không gian cộng đồng, hồ sơ, bạn bè, nhóm, tương tác, nhắn tin; MFA cho tài khoản Nhịp ngày.
- Tổ chức và phân cấp giao việc, nghiệm thu, đổi hạn, lịch sử, kiểm tra quyền phía máy chủ.
- Gợi ý việc đúng ca làm, theo ưu tiên, mức quan trọng, hạn và trạng thái; người dùng chủ động mở, bỏ qua hoặc tùy chỉnh. Không tự ý đổi lịch hay trạng thái.
- Báo cáo cá nhân và doanh nghiệp theo kỳ; lọc ngày giao, hạn, nghiệm thu, người nhận, đơn vị, trạng thái; Excel (.xlsx) nhiều sheet, CSV chi tiết, In / Lưu PDF. Excel tạo ở trình duyệt, không tải dữ liệu báo cáo lên dịch vụ khác.
- Chỉ tính tỷ lệ checklist trên mục đã đánh giá có áp dụng. Báo cáo doanh nghiệp phản ánh trạng thái hiện tại của công việc trong phạm vi phân quyền, không tái dựng lịch sử tại ngày kết thúc kỳ. Tỷ lệ nghiệm thu loại việc hủy; đúng hạn chỉ tính việc có ngày nghiệm thu.

## Phát triển

Yêu cầu Node.js 22 trở lên.

```sh
npm install
npm test
npm run build
```

Build tạo public/login.js và public/providers.js. Khi chạy local, dùng Vercel CLI (vercel dev) để phục vụ cả giao diện và API. Tài khoản, cộng đồng, doanh nghiệp cần cấu hình Vercel Blob riêng tư. Không nhập dữ liệu thật vào môi trường phát triển chưa được xác thực.

## Triển khai Vercel

1. Import repository này vào Vercel, Framework Preset Other, Build Command npm run build, Output Directory public.
2. Cấu hình Node.js 22 hoặc 24.
3. Tạo hoặc kết nối Private Blob Storage. Thêm BLOB_READ_WRITE_TOKEN vào biến môi trường (không commit).
4. Cấu hình NH_TOTP_KEY là khóa ngẫu nhiên 32 byte dạng hex, giữ nguyên khóa của môi trường đang sử dụng để không làm mất khả năng xác thực MFA.
5. NH_DATABASE_URL là tùy chọn cho dữ liệu tổ chức PostgreSQL. Chỉ bật sau khi xác nhận quyền, sao lưu và kiểm tra di chuyển dữ liệu. Tài khoản/cộng đồng vẫn lưu Blob.
6. Đăng ký OAuth Google/Microsoft và thiết lập các Client ID công khai, origin/redirect URL chính xác theo domain deploy. Không nhúng Client Secret vào frontend.
7. Chạy build và kiểm tra đăng nhập, phân quyền, đồng bộ, báo cáo bằng dữ liệu mẫu trước khi đưa dữ liệu thật vào.

Không đưa file bảng tính cá nhân, token, OTP secret, file .env hay dữ liệu doanh nghiệp lên GitHub.

## Báo cáo

- Cá nhân → Báo cáo → chọn kỳ → Xem báo cáo → chọn định dạng xuất.
- Doanh nghiệp → Báo cáo → chọn kỳ và bộ lọc → Xem báo cáo. Chỉ xuất công việc đã được API cấp quyền xem.
- In / Lưu PDF mở hộp thoại in của hệ điều hành hoặc trình duyệt; chọn Lưu dưới dạng PDF nếu có.
- Khi chưa đăng nhập hoặc chưa kết nối bảng tính, dữ liệu cá nhân ở chế độ thử lưu cục bộ. Bản mẫu doanh nghiệp không lưu vào máy chủ. Bảng tính kết nối thật cần OAuth, checklist mẫu hỗ trợ 2027–2028.
- Bản V6.0.1 không tự động gửi báo cáo, không thay đổi bảng tính để xuất báo cáo.

## Kiểm thử

npm test chạy kiểm thử ngày/kỳ, tỷ lệ báo cáo, xuất dữ liệu, phân quyền và luồng giao việc, API Blob/PostgreSQL giả lập, xác thực MFA và cộng đồng. Vercel chạy lại các kiểm thử trước khi build.
