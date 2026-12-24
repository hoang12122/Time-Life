# Đặc tả kiến trúc V8 · bản kiểm thử

## Màn hình
5 mục chính trên Android/iOS và PC: Hôm nay, Lịch, Trợ lý, Kết nối, Cá nhân. Desktop rail trái, nội dung chính; mobile bottom nav, nội dung dọc, thao tác chạm ≥44px. Không bắt người dùng chọn công ty trước khi xem lịch. Màn hình Hôm nay: hiện tại, tiếp theo, cảnh báo, timeline ngày, hành động "Thay đổi lịch", "Ghi nhận", "Trợ lý"; chức năng nâng cao có đường dẫn rõ. Lịch tuần giữ form Buổi/Khung giờ tham chiếu/T2–CN cố định, cuộn ngang trên mobile; lịch danh sách ngày và tháng để dùng thuận trên màn hình nhỏ. Không bỏ tính năng V7 nếu chưa có thay thế. Màu theo hoạt động + nhãn chữ. Dữ liệu mẫu phải gắn nhãn.

## Hợp đồng dữ liệu
- Tất cả các khoảng thời gian dùng [start,end) theo phút tuyệt đối dựa ngày serial Excel, TZ Việt Nam; tách qua nửa đêm để tính ngày/tuần. ID ổn định, nguồn, loại, trạng thái; lịch cơ sở không bị ghi đè bởi ngoại lệ.
- Personal snapshot V7 mở rộng trường `schedule8` tùy chọn: lịch lặp theo thứ, ngoại lệ theo ngày, thời gian thực tế, năng lượng/ngủ; cấu trúc strict, giới hạn số bản ghi. Không lưu token, dữ liệu công ty hoặc snapshot workbook vào dữ liệu cá nhân.
- Company source: quyền hiện có của workdayRead; lấy riêng ca/lịch nghỉ/OT đã tự xác nhận bắt đầu, lịch phát sinh, task dự kiến/phụ thuộc. Thời gian riêng không gửi API công ty.
- Coordinator pure: tạo các segment không chồng lấn từ lịch cơ sở, ngoại lệ, ca công ty, phiên đã xác nhận; giữ sự kiện riêng trùng ca dưới cảnh báo. Ca nghỉ không được coi là ca làm. Khi không xác minh được nguồn công ty/Excel, không cho xác nhận phiên mới. Không tạo việc tự động ngoài khung đủ điều kiện.
- Luồng gợi ý: lập cửa sổ 30 phút, loại ngủ, vận động, ăn, nghỉ, lịch đã có, ca doanh nghiệp và ngày nghỉ/thiếu ngủ/mệt. Bù chỉ từ khung tự học/trống đồng ý, giữ tối thiểu 60 phút trống/ngày và tối đa 90 phút bù/ngày; giữ ít nhất 30 phút giữa phiên. Tính còn theo phần đã thực/đã xác nhận, không tự hoàn thành nhiệm vụ. Ưu tiên 35/35/20/10 (importance/urgency/goal/backlog) trong hạn, không nhồi sau hạn. Đề xuất dời/giảm phạm vi/chuyển giao khi thiếu thời gian. Không phát sinh OT tự động. Khi xác nhận, đọc lại nguồn và kiểm tra xung đột.
- Sync V7: compare-and-swap revision; không tự ghi đè nếu xung đột, giữ backup. Preview có namespace riêng; không di chuyển kho production. Local time log tách kế hoạch; báo cáo từng kỳ, không đếm trùng phút. Workbook V2 giữ bố cục và công thức; write only với opt-in + kiểm tra ô gốc.
- Hybrid native: Capacitor đóng gói chính UI và JS trong binary với native local WebView có assets (không server.url, không companion/launcher). Native HTTP tới duy nhất API HTTPS đã cấu hình; cookie/phiên xác thực phải được nghiệm thu trên OS. Google/Microsoft OAuth chỉ dùng luồng browser được nhà cung cấp hỗ trợ, cần client ID/redirect và consent, không nhúng login provider vào WebView. Native notifications local có permission; push doanh nghiệp nền cần APNs/FCM và backend riêng, không giả lập. PC là web/PWA dùng cùng bộ quy tắc. Native Android AAB/APK, iOS archive/TestFlight cần ký phù hợp. Không ghi khóa vào repo.

## Ma trận nghiệm thu (release gate)
| ID | Kịch bản | Pass khi |
|---|---|---|
| A01 | Người dùng không có doanh nghiệp | Dùng được lịch, checklist, nhiệm vụ, mục tiêu, báo cáo không cần công ty |
| A02 | 06:00, 07:45, 08:10, 12:00, 16:45, 17:10, 19:15, 22:15 | Cùng lịch hiển thị đúng hoạt động; ca thực tế/đi lại/đời sống không trùng hiển thị giả |
| A03 | Hủy/rút ngắn học, có việc tồn | Phân lại chỉ khung giải phóng, giữ 60p nghỉ, tối đa 90p, có xác nhận |
| A04 | Mệt, ngủ thiếu, ngày nghỉ, lịch thể thao | Không ép bù. Không cắt ngủ/ăn/nghỉ/sport |
| A05 | Ca đổi, ca đêm, ca nhiều tổ chức, OT tự nguyện, lệch phiên | Cảnh báo xung đột, không tự dời, không tự kéo giờ làm |
| A06 | Nhiệm vụ không thể chia, deadline, blocker, việc phát sinh | Xếp trong ca/hạn khả dụng, báo thiếu, quản lý quyết định cuối |
| A07 | Điều chỉnh lịch + ghi thực tế | Không sửa cơ sở, có hủy, không đếm kép; thời gian thực được phân biệt |
| A08 | 7-day + month/phone 360px/PC 1280px | Form Excel đúng 7 cột, không vỡ bố cục, thao tác 5 mục, a11y bàn phím/chạm; mobile không bắt cuộn ngang ở ngoài bảng |
| A09 | Manager/worker/lead/admin + outsider | Cấp quyền chính xác, báo cáo và nhiệm vụ cấp trên/cấp dưới, dự án/OKR/Gantt/Kanban, không rò lịch riêng |
| A10 | Cá nhân/nhóm/tổ chức | Đăng ảnh, bình luận, reaction, share kiểm tra quyền phạm vi; nhắn tin |
| A11 | Hai thiết bị | Revision conflict, logout/account isolation, lịch riêng không mất; kiểm tra thực tế online/offline |
| A12 | Excel V2/Sheets OAuth | Đọc đúng mẫu, giữ C5:I15 kể cả merged cell, kiểm tra công thức và read-only/opt-in, test thật; QR MFA không thay OAuth |
| A13 | Android và iOS native | Binary có assets, 5 màn hình mở trong app/offline, login/sync qua API, notification permission, install vật lý; không chỉ browser |
| A14 | Báo cáo | Tỷ lệ đúng, xuất XLSX/CSV/PDF; kết quả role/date đúng; thành tích cho nghỉ/mục tiêu, không điểm OT |
| A15 | Production | E2E thật, bảo mật/backup, OAuth, datastore, ký, duyệt chủ sở hữu. Không promote nếu bất kỳ gate bắt buộc chưa xác minh. |

## Thiết kế trước triển khai
`03-thiet-ke.html` là bản thiết kế tĩnh responsive với tình huống mẫu độc lập (không nhầm với dữ liệu người dùng). Sau khi chốt luồng, hiện thực UI bằng cùng nhãn/hành động; giữ module cũ làm chi tiết. Thiết kế không phải bằng chứng chức năng. Các lựa chọn kỹ thuật ở alpha phải đánh giá tiếp dựa trên kết quả test, không đổi main.
