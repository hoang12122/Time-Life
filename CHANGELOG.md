# Nhật ký cập nhật Time-Life

Mỗi bản phát hành có nhánh riêng. Nhật ký ghi theo nhóm tính năng mới, cải tiến, sửa lỗi, kiểm thử và giới hạn còn lại. Ngày theo giờ Việt Nam.

## [6.1.0] — 2026-12-24

Nhánh: `release/v6.1.0` · Phát triển từ V6.0.1.

### Tính năng mới
- Kế hoạch tập trung theo tuần: xếp bài tập và tự học theo hạn, mức quan trọng và mục tiêu; chia phiên 30 phút, chọn giới hạn ngày 30/60/90 phút, có ít nhất 30 phút nghỉ giữa phiên.
- Xác nhận hoặc bỏ qua từng đề xuất; kiểm tra nguồn lịch trước khi xác nhận và bắt đầu; ghi nhận, mở lại hoặc bỏ phiên; hiển thị phiên cũ chưa ghi nhận để người dùng chủ động bù sang tuần khác.
- Dùng giờ nghỉ học trong bản mẫu chỉ khi người dùng bật. Khi kết nối PMS V2.0, chỉ lấy ô trống/tự học/bài tập chung không cảnh báo, đọc số phút thực tế và bỏ ngày ưu tiên nghỉ. Không xếp việc doanh nghiệp ngoài ca làm.
- Mở đồng hồ tập trung từ phiên đã xác nhận đang diễn ra. Báo cáo số phiên thực hiện theo tuần ngay tại kế hoạch.
- Danh sách ưu tiên doanh nghiệp trong thẻ gợi ý trên Hôm nay: chọn trực tiếp một trong 10 việc đầu, vẫn giữ quyền quyết định và phân quyền cũ.

### Cải tiến
- Lưu mức quan trọng và mục tiêu của nhiệm vụ thử trên thiết bị; hiển thị đầy đủ nút Báo cáo trên màn hình nhỏ.
- Không thay đổi form lịch 7 ngày, bảng tính, cấu trúc dữ liệu máy chủ hay cơ chế giao việc đã có. Cache PWA cập nhật phiên bản.
- Lịch phiên tập trung lưu riêng trên trình duyệt theo tài khoản và nguồn lịch; không ghi ngược vào bảng tính. Không tự đánh dấu hoàn thành nhiệm vụ gốc. OAuth thật và đồng bộ đa thiết bị của kế hoạch chưa được triển khai.

### Kiểm thử
- `test-planner.cjs`: giờ nghỉ học tự chọn, ưu tiên, giới hạn ngày và khoảng nghỉ, không dùng giờ bảo vệ, dữ liệu lỗi, khối lịch trùng/đã có nhiệm vụ, phút còn lại và phiên đã xác nhận.
- Chạy lại bộ kiểm thử V6.0.1 khi build, triển khai preview trước khi phát hành production.

## [6.0.1] — 2026-12-24

Nhánh: `release/v6.0.1`

### Sửa lỗi
- Gợi ý công việc trước 06:00/07:00 lấy đúng ngày lịch trước đó; không hiển thị sai từ cuối ngày hoặc tuần chưa đọc.
- Khi gợi ý rỗng, ẩn hoặc lỗi kết nối, xóa dữ liệu gợi ý cũ khỏi các nút điều hướng.
- Tính ngày hiện tại theo giờ Việt Nam khi chuyển màn hình và chọn kỳ báo cáo, kể cả mở ứng dụng qua nửa đêm.
- Báo cáo cá nhân kết nối bảng tính giới hạn kỳ trong vùng 2027–2028 của mẫu; chọn kỳ nhanh không vượt vùng dữ liệu, kể cả năm nhuận.
- Xóa kết quả xuất cũ trước khi kiểm tra lại kỳ; thay đổi bộ lọc trong lúc tải không làm vẽ lại toàn bộ màn hình, kết quả quá hạn theo bộ lọc bị bỏ qua.
- Giữ công việc đã đóng của nhân viên tạm ngừng trong báo cáo cấp quản lý có quyền; người ngoài nhánh vẫn không có quyền xem, không thể giao việc mới cho thành viên tạm ngừng.
- Kiểm tra ưu tiên và mức quan trọng theo số nguyên trong danh mục, từ chối giá trị trống hoặc sai kiểu khi cập nhật; tránh cập nhật nửa chừng.
- Không lỗi khởi động vì dữ liệu tùy chọn trên trình duyệt bị hỏng. Phục hồi phần hợp lệ của dữ liệu mẫu và đồng hồ.
- Cập nhật bộ nhớ đệm PWA, loại bỏ cache bản cũ; không xử lý dự phòng offline cho đường dẫn API.

### Kiểm thử
- Bổ sung `test-patch.cjs` cho dữ liệu trình duyệt lỗi, lịch qua nửa đêm, giao thời giữa ngày thường và cuối tuần, giới hạn kỳ, năm nhuận, phân quyền lịch sử, kiểm tra ưu tiên.
- Chạy lại các kiểm thử cũ về báo cáo, giao việc, phân quyền và MFA khi build.
- Giữ nguyên cấu trúc dữ liệu backend và bảng tính V2.0. Không di chuyển cơ sở dữ liệu.

### Triển khai
- Bản sửa lỗi độc lập trên nhánh release/v6.0.1; không merge main.
- Build preview trên Vercel trước khi phát hành production. Kiểm tra đồng bộ OAuth thật cần tài khoản và bảng tính được cấp quyền.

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
