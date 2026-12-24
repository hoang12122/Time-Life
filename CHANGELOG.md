# Nhật ký cập nhật Time-Life

Mỗi bản phát hành có nhánh riêng. Nhật ký ghi theo nhóm tính năng mới, cải tiến, sửa lỗi, kiểm thử và giới hạn còn lại. Ngày theo giờ Việt Nam.

## [6.0.0] — 2026-12-24

Nhánh: `release/v6.0.0`

### Bổ sung
- Trung tâm báo cáo cá nhân theo ngày, tuần, tháng và kỳ tùy chọn.
- Báo cáo doanh nghiệp theo hạn hoàn thành, ngày giao hoặc ngày nghiệm thu; lọc theo người nhận, đơn vị và trạng thái.
- Xuất Excel XLSX nhiều sheet (tổng quan, chi tiết, nhóm theo người nhận hoặc thói quen), CSV chi tiết UTF-8, in hoặc lưu PDF qua hộp thoại trình duyệt.
- Thống kê nhiệm vụ, tỷ lệ hoàn thành checklist, việc đang mở, chờ duyệt, quá hạn, đã nghiệm thu, đã hủy và tỷ lệ nghiệm thu đúng hạn.

### Cải tiến và sửa
- Tách mục chưa ghi nhận và không áp dụng khỏi mẫu số tỷ lệ checklist; hiển thị riêng số lượng để tránh nhầm với chưa hoàn thành.
- Tỷ lệ nghiệm thu loại bỏ việc đã hủy. Tỷ lệ đúng hạn chỉ tính kết quả có ngày nghiệm thu.
- Xuất báo cáo doanh nghiệp theo phạm vi công việc được API cấp quyền; không trộn dữ liệu cá nhân vào báo cáo doanh nghiệp.
- Ô văn bản trong XLSX lưu dưới dạng chuỗi; CSV phòng ngừa việc dữ liệu văn bản bị hiểu nhầm thành công thức.
- Báo cáo tạo tại trình duyệt, không tự ghi đè bảng tính gốc.
- Cập nhật giao diện, tên phiên bản và bộ nhớ đệm PWA.

### Kiểm thử
- Đã chạy kiểm thử báo cáo, lọc kỳ và trạng thái, công thức tỷ lệ, xuất Excel/CSV, phân quyền, giao việc và xác thực.
- Đã kiểm tra XLSX bằng trình đọc openpyxl và tải báo cáo từ ứng dụng Vercel bằng dữ liệu mẫu.
- Đã triển khai V6.0 lên Vercel. Việc push nhánh này không tự thay đổi bản production.

### Giữ lại
- Luồng giao việc đa cấp, trao đổi, cập nhật tiến độ, trình duyệt và nghiệm thu.
- Gợi ý theo giờ làm, ưu tiên, mức quan trọng và thời hạn; người dùng quyết định hành động.
- Lịch 7 ngày, checklist, môn học, nhiệm vụ, đồng hồ tập trung, cộng đồng, MFA và giao diện PWA.
- Kết nối bảng tính Excel Online / OneDrive hoặc Google Sheets theo cấu hình OAuth.

### Lưu ý
- Báo cáo công việc phản ánh trạng thái hiện tại của các việc trong kỳ lọc, không tái dựng chính xác trạng thái lịch sử tại ngày kết thúc kỳ.
- Đồng bộ bảng tính thật cần cấu hình OAuth và quyền truy cập. Kết nối PostgreSQL tùy chọn cần xác minh trước khi bật.
- Repository này chứa mã nguồn và cấu hình mẫu; không chứa dữ liệu người dùng, thông tin xác thực hay bảng tính riêng tư.
