# Rà soát trải nghiệm cá nhân — V8 alpha

## Nguyên tắc

Lịch của người dùng là trọng tâm. Chỉ ghi nhận điều chỉnh khi người dùng chọn; ưu tiên giấc ngủ và nghỉ ngơi, không tự ép bù thể thao. Dữ liệu cá nhân và doanh nghiệp phải tách quyền. Không gọi bản alpha là bản hoàn thiện khi chưa nghiệm thu các luồng thực tế.

## Phát hiện và thay đổi

- Khi thử một ngày không học bằng ngoại lệ trên Preview, lịch trong ngày hiển thị nghỉ nhưng ô lịch tuần vẫn đặt lịch học cơ sở ở trên. Sau sửa đổi, ô lịch cá nhân hiển thị các khoảng đang áp dụng, kể cả khi chỉ thay một phần của buổi học. Phiên tập trung đã xác nhận được hiển thị và có cảnh báo khi trùng lịch.
- Biểu mẫu đổi lịch học tối cũ tự đảo giữa hai trạng thái khi nhấn Lưu, không cho chọn đích rõ ràng. Biểu mẫu mới hiển thị trạng thái hiện tại và yêu cầu người dùng chọn phương án; không tự xóa phiên đã xác nhận, không ghi đè lịch lặp, ngoại lệ hoặc lịch thi trong buổi tối.
- Bảng 7 ngày giữ hàng, cột, ô gộp và màu như trước. Trên màn hình hẹp có chỉ dẫn cuộn ngang. Đây chưa phải nghiệm thu so sánh đầy đủ với mẫu ảnh và thiết bị di động thật.

## Chưa đạt để phát hành

1. OAuth Google/Microsoft, khóa MFA, domain và tenant doanh nghiệp chưa được cấu hình và kiểm thử trọn luồng bằng tài khoản thật.
2. Chưa kiểm thử việc đồng bộ hai chiều và xử lý xung đột bằng bản sao bảng tính thật qua ứng dụng. Không mặc định ghi vào tệp gốc.
3. Danh mục môn học hiện gắn năm mục đầu với năm buổi tối trong tuần; cần kiểm chứng và mở rộng để phản ánh lịch học thực tế, lịch thi và tự học linh hoạt.
4. Chưa nghiệm thu quy trình lãnh đạo giao việc đến nhân viên, quyền riêng tư và điều phối lịch hai chiều với doanh nghiệp thật.
5. Chưa thử trên Android/iOS vật lý, xác nhận thông báo nền khi đóng ứng dụng hoặc nghiệm thu với người dùng nhiều độ tuổi.

## Kiểm thử của bản sửa này

Kiểm thử tự động với dữ liệu giả lập cho lịch cơ sở, thay toàn bộ hoặc một phần, ưu tiên ngoại lệ, phiên đã xác nhận, cảnh báo trùng lịch, đổi trạng thái rõ ràng và bảo vệ khi đổi tài khoản. Việc kiểm tra giao diện thực hiện trong Preview bằng dữ liệu mẫu tách biệt; không thay đổi dữ liệu cá nhân hoặc bảng tính gốc.
