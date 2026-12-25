# V8.0 · Rà soát yêu cầu và truy vết
Ngày rà soát: 24/12/2026 (Việt Nam). **Không phải bản phát hành ổn định.**
Nguồn: Quan_ly_thoi_gian_2027_Smart.xlsx (8 sheet), Personal_Management_System_V2.0.xlsx bản sửa form (20 sheet), README/CHANGELOG/mã nguồn V6.0–V7.5.1 và yêu cầu hội thoại. Chỉ đọc workbook; không đưa workbook hoặc nội dung riêng lên GitHub.

## Gốc sản phẩm
Cá nhân trước, doanh nghiệp hỗ trợ trong ca; dùng được khi không tham gia công ty. Một lịch thống nhất; đi làm T2–T6, dậy 06:00, đi lại và làm 8h, về 18:30; học 19:00–21:30 theo môn thực tế; thể thao, tự học, bài tập, gia đình, giải trí, nghỉ. Khung học 5 tối là giả định trong Excel chứ không phải lịch bất biến. Ngủ cơ sở 22:00–06:00 (cuối tuần đến 07:00). Không thưởng OT hoặc số giờ sử dụng. Quyền riêng tư, thao tác đơn giản.

## Traceability 20 sheet V2.0
| Sheet nguồn | V7.5.1 (đọc code) | V8 yêu cầu / nơi dùng |
|---|---|---|
| Dashboard | Checklist, báo cáo; nhiều thẻ rời | Hôm nay; tỷ lệ có mẫu số rõ; thống kê từ ghi nhận |
| Lịch 7 ngày | Giữ 11 hàng và cột ngày | Bảo toàn form, thêm dòng thời gian đọc chung, không sửa công thức |
| Lịch tháng | Chưa có màn hình tương ứng | Lịch tháng có điều hướng ngày |
| Lịch cơ sở | Mẫu cứng trong JS, Excel có 336 ô | Cấu hình ca, lịch lặp theo ngày, ghi nguồn |
| Lịch thực tế | Phiên tập trung / công ty, chưa đủ nhật ký cá nhân | Ghi khoảng đã làm và phút thực, không tự chấm theo kế hoạch |
| Danh mục môn học | Tên môn, không đủ trường thông tin | Tên/mã, giờ, giảng viên, tài liệu, thi |
| Bài tập và lịch thi | Nhiệm vụ chung | Hạn/ước lượng/ưu tiên; lịch thi cố định riêng |
| Công việc và dự án | Hai phạm vi, phân quyền API | Nguồn riêng và doanh nghiệp, không nhân đôi |
| Kế hoạch tự học | Kế hoạch 30 phút | Điều phối 30–60 phút hoặc 30 phút, có nghỉ |
| Thể thao | Checklist / mẫu cố định | Lịch linh hoạt, không ép bù |
| Sức khỏe và nghỉ ngơi | Cờ ưu tiên nghỉ; đọc cảnh báo Excel | Năng lượng, ngủ thực tế riêng tư; giữ giờ nghỉ |
| Đời sống cá nhân | Chỉ khung trong mẫu | Lịch hẹn cá nhân/gia đình, ngoại lệ |
| Mục tiêu cá nhân | Goal có định lượng | Giữ + kết nối ưu tiên |
| Nhiệm vụ tồn đọng | Gợi ý phiên và phần còn | Còn phút, không đếm kép; bù liên ngày/tuần |
| Điều phối tự động | Planner, mix, Workday, Bridge tách | Coordinator khoảng thời gian chung, quyết định giải thích |
| Ngoại lệ lịch | Workbook; local bật/tắt học | Sửa khoảng ngày cụ thể, giữ lịch cơ sở |
| Checklist hằng ngày | Có, năm workbook 2027–28 | Giữ 8 mục; chỉ hoàn thành/(hoàn thành+chưa hoàn thành) |
| Thống kê tuần | Báo cáo theo ngày | Tỷ lệ và thời gian thực có nguồn, không lấy giờ dự kiến thành thực |
| Thống kê tháng | Báo cáo theo kỳ | Giữ + lịch tháng |
| Cấu hình và hướng dẫn | Nhiều màn hình | Hồ sơ / lưu trữ / quyền / giới hạn thời gian |

Smart.xlsx 8 sheet: Tổng quan, Lịch 7 ngày, Nhật ký, Thống kê tuần, Thống kê tháng, Hướng dẫn, Chi tiết lịch, Bù đắp tự động đều ánh xạ vào bảng trên. Smart cho nghỉ/rút ngắn học và năng lượng; chỉ bù trong phần được giải phóng. V2 quy định ngủ tối thiểu 8h, nghỉ từ giờ trống 60 phút, bù tối đa 90 phút/ngày, trọng số 35% quan trọng, 35% cấp thiết, 20% mục tiêu, 10% tồn đọng; cảnh báo tải 15h/ngày. Các số là mặc định người dùng có thể đổi trong phạm vi an toàn, không dùng làm tiêu chuẩn hiệu suất doanh nghiệp.

## 15 nhóm cơ chế tái cấu trúc (đặc tả nghiệm thu)
1. Ba lớp cơ sở/điều chỉnh/thực tế, nguồn rõ; 2. kiểm tra trùng và kề ca/qua đêm; 3. priority; 4. hạn + phụ thuộc; 5. bù liên ngày, liên tuần; 6. giới hạn sức khỏe/ngủ; 7. không ép bù thể thao; 8. thời gian dự phòng/nghỉ; 9. xác nhận trước ghi; 10. checklist/đánh giá đúng mẫu số; 11. mục tiêu/ràng buộc; 12. môn/thi/học; 13. doanh nghiệp phân cấp, workload, báo cáo; 14. đồng bộ tài khoản/xung đột/Excel; 15. riêng tư/gamification lành mạnh/social + native notification.

## Đặc tả mở rộng qua phiên bản
- V5/V6: phân cấp giao việc, xác minh quyền phía server, xem ca theo thời điểm, báo cáo XLSX/CSV/PDF, Android/iOS/PC, lưu Google/Microsoft theo quyền.
- V6.1/V7: trợ lý, mục tiêu, OKR, nhắc, đồng bộ đa thiết bị, backup/xung đột, thành tích lành mạnh.
- V7.1–7.2: dự án/Kanban/Gantt/mốc/phụ thuộc, phòng ban, tải, nguy cơ, phân bổ, phê duyệt báo cáo. Không tự quyết người phù hợp, chỉ đề xuất.
- V7.3–7.4: ảnh bài đăng, phạm vi cá nhân/nhóm/tổ chức, bình luận/share/reaction; ca, OT đồng thuận, phê duyệt, dự phòng, công việc phát sinh, start/pause/done, ghi khó khăn, bàn giao, cuối ca. Không ép OT, không dừng việc an toàn trái quy trình; không tính lương tự động.
- V7.5: chuyển tiếp hai chiều; V7.5.1: mobile companion chỉ mở browser, không chấp nhận là app đầy đủ.
- OAuth QR: MFA QR cho tài khoản nội bộ khác OAuth. Google/Microsoft yêu cầu cấu hình ứng dụng và consent chính thức; không nhập mật khẩu/secret/OTP vào bên thứ ba, không giả lập OAuth. Chỉ đánh dấu đạt khi chạy thử hai nhà cung cấp với tài khoản được phép.

## Phạm vi V8 alpha và khóa phát hành
Tái thiết giao diện, lớp Coordinator, dữ liệu lịch riêng và nhật ký. Tái sử dụng các module cũ có test; không xóa dữ liệu. Native phải đóng gói local UI dùng chung, không mở website thay ứng dụng. Hướng hybrid Capacitor với native HTTP, native nhắc phiên riêng; OAuth ngoài browser cần luồng chuẩn riêng; chưa xác minh không cấp nhãn đạt. Test thiết bị thật, OAuth thật, Excel/OneDrive/Sheets, Neon, WCAG thực tế, tải và bảo mật là các cổng bắt buộc trước production. Không có bằng chứng thì không phát hành ổn định.
