# Biên bản kiểm thử V8.0.0-alpha.1 — 24/12/2026
**Kết luận: CHƯA ĐỦ ĐIỀU KIỆN PHÁT HÀNH ỔN ĐỊNH.** Đây là bản thử nghiệm có mã nguồn trên nhánh riêng, không merge main, không thay V7.5.1. Không dùng dữ liệu công ty thật khi chưa được phê duyệt.

## Bằng chứng
- `npm run build`: thành công. 18 dòng PASS cùng kiểm thử Authenticator, bao gồm toàn bộ bộ kiểm thử từ V7.5.1 và bộ `test-coordinator-v8.cjs` mới; backend Blob giả lập và PostgreSQL PGlite.
- Chromium headless thực: 360×900 và 1280×900, mỗi kích thước 5 màn hình Hôm nay/tuần/tháng/điều chỉnh/cá nhân; 10 lần đo chiều rộng, không tràn trang; kiểm tra bảng 9 cột (Buổi + Khung giờ + 7 ngày), modal tạo ngoại lệ, ngoại lệ phản ánh khi trở lại Hôm nay. API trong test được mock; không phải E2E production. Test có thể lặp bằng `docs/v8/browser-check.mjs` cùng playwright-core và @sparticuz/chromium. Đã sửa bảng desktop để hiện đủ 7 ngày và bỏ giới hạn chiều cao.
- Capacitor 7.6.11: sinh Android và iOS, sync 47+ assets cùng core; test-mobile-v8.cjs kiểm tra HTML/CSS/JS khớp bản web, không server.url, không nhúng login Google. SDK Android chưa có trong môi trường local; không có Xcode/CocoaPods. CI native build thử đã cấu hình, kết quả compile/ký/cài vật lý chưa được xác minh.
- Đã phân namespace preview-v8/ để tránh cập nhật dữ liệu V7 hoặc production. Không thay đổi Excel gốc.
- Báo cáo cá nhân thêm phút thực tế và sheet Nhật ký trong XLSX. Không cộng giờ kế hoạch như thực tế, không đếm chồng khoảng actual. CSV hiện vẫn xuất checklist; PDF qua in/lưu trên trình duyệt, chưa xác nhận share sheet native.

## Gate
| Gate | Trạng thái | Bằng chứng / phần còn thiếu |
|---|---|---|
| A01 | PARTIAL | UI guest + regression; cần thử người dùng thật |
| A02 | PARTIAL | pure test các mốc ca ngày, timeline UI; chưa test ca thật |
| A03 | PARTIAL | giới hạn slots, giữ 60p, tối đa 90p, xác nhận và loại quá hạn; cần validate Excel live |
| A04 | PARTIAL | health/rest và sport protection; thiết lập ngủ cố định theo mẫu trong alpha |
| A05 | PARTIAL | bridge, night, overtime, xung đột nhiều ca; chưa test doanh nghiệp thật |
| A06 | PARTIAL | Workday test và workflow; cơ chế phân bổ cho dự án chạy trên module doanh nghiệp hiện có, chưa benchmark |
| A07 | PARTIAL | overlay lịch lặp/ngoại lệ và actual có nhật ký; thao tác xóa và kiểm tra giao nhau; chưa test đa thiết bị |
| A08 | PARTIAL | 360/1280 browser pass; cần accessibility/người lớn tuổi/thiết bị vật lý và đối chiếu hình gốc |
| A09 | PARTIAL | kiểm thử quyền/đơn vị/quản lý/nhân viên; cần tenant thực + security review |
| A10 | PARTIAL | integration ảnh, reaction, comment, share ACL; cần thử file lớn/offline |
| A11 | PARTIAL | revision & isolation tests; chưa đăng nhập hai thiết bị thật |
| A12 | BLOCKED | thiếu OAuth Google/Microsoft và kiểm thử với workbook cloud thật; không ghi giả |
| A13 | BLOCKED | asset sync đạt; chưa xác minh APK/AAB và bản iOS đã ký/cài trên Android/iPhone vật lý, phiên API native và quyền thông báo |
| A14 | PARTIAL | report tests, XLSX/CSV; PDF native và báo cáo mới cần E2E |
| A15 | BLOCKED | Chủ sở hữu chưa nghiệm thu, thiếu thiết bị, OAuth, backup/security review và production E2E |

## Giới hạn thiết kế còn tồn tại
- Lịch riêng trong ứng dụng và workbook là hai nguồn được chọn rõ ràng; V8 không tự ghi ngoại lệ/actual vào Excel hoặc Sheets. Nếu nguồn doanh nghiệp không truy cập được, không xác nhận gợi ý mới. Đồng bộ khi đóng ứng dụng / push notification vẫn cần backend.
- Bộ điều phối thống nhất trục thời gian; Workday vẫn là engine chuyên trách doanh nghiệp, Planner chuyên trách gợi ý cá nhân. Không di chuyển tự động nhiệm vụ công ty ra ngoài ca. Cho đến khi có kiểm thử tích hợp thực, không gọi là sản phẩm hoàn thiện.
- Native đóng gói local, không phải remote launcher, nhưng chưa có Android/iOS binary V8 được nghiệm thu. Phiên HTTP, browser OAuth and file exports native cần kiểm tra trên thiết bị. Đừng gửi bản test cho người dùng doanh nghiệp như bản ổn định.

### CI native lần 1
- Android: bước npm/test/Capacitor asset contract thành công; Gradle compile thất bại do runner Java 25 (class major version 69) không tương thích Gradle 8.11.1. Bổ sung Java 21, SDK 35 có checksum và version/icon native; kiểm tra lại ở workflow kế tiếp. iOS đang chờ runner. Không có APK V8 đạt nghiệm thu.

### Điều chỉnh mặc định
- Tài khoản/thiết bị mới không tự điền môn học giả. Lịch cơ sở mặc định 08:00–12:00 và 13:00–17:00 (8 giờ), di chuyển 06:30–08:00 / 17:00–18:30. Đây là giả định minh họa từ khung giờ người dùng; lịch lặp và ca doanh nghiệp cho phép thay đổi. Form tuần gốc giữ khối đi làm gộp.
