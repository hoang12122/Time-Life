## Sửa cập nhật ngày V8.0.0-alpha.2

- Làm mới nhãn ngày khi sang ngày mới, kể cả khi đang xem ngày khác hoặc tệp bảng tính đang ở tuần trước; không tự thay tuần chung trong bảng tính.
- Kiểm thử chuyển ngày theo giờ Việt Nam với ngày đang xem, ngày đã chọn khác và tệp ở tuần trước. Chưa kiểm thử luồng đồng bộ tệp thật.

## Sửa lịch tuần V8.0.0-alpha.2

- Trong lịch cá nhân, ô lịch có điều chỉnh hiển thị khung đang áp dụng; điều chỉnh một phần vẫn hiển thị các phần còn lại theo lịch gốc. Phiên tập trung đã xác nhận và xung đột được thể hiện trong ô tương ứng.
- Đổi lịch học tối yêu cầu chọn rõ có học hay nghỉ, không còn đảo trạng thái chỉ bằng nút Lưu. Giữ nguyên phiên tập trung và không ghi đè lịch lặp, ngoại lệ hoặc lịch thi đã có.
- Khi đổi ngày hoặc chọn lại phương án, xóa cảnh báo cũ; việc đổi ngày yêu cầu chọn lại phương án để tránh áp dụng nhầm.
- Giữ bố cục 7 ngày và đường đọc bảng tính hiện tại. Chưa kiểm thử đồng bộ với tệp thật hoặc thiết bị di động vật lý.

## Cải thiện bảo mật tài khoản V8.0.0-alpha.2

- Thêm đổi mật khẩu với xác thực mật khẩu cũ, MFA nếu đã bật, và hủy phiên trên thiết bị khác.
- Giới hạn số lần nhập sai khi xác minh mật khẩu để thiết lập hoặc thay đổi phương thức bảo mật.
- Thông báo rõ khi MFA chưa sẵn sàng trên máy chủ, không hiển thị nút thiết lập khi thiếu cấu hình.
- Kiểm thử mô phỏng các phiên, mật khẩu cũ, mã dự phòng một lần, giới hạn thử sai và biểu mẫu. Chưa thay thế kiểm thử trên dịch vụ hoặc thiết bị thật.

## Cải thiện tài khoản V8.0.0-alpha.2

- Tách màn hình đăng nhập và tạo tài khoản, kiểm tra nhập lại mật khẩu và hiển thị lỗi ngay tại biểu mẫu.
- Nút tài khoản mở thẳng hồ sơ và nút đăng xuất sau khi đăng nhập; bản native chưa có API hiển thị rõ trạng thái chưa kết nối.
- Giới hạn thử sai mật khẩu theo tài khoản; báo rõ khi máy chủ chưa cấu hình khóa MFA.
- Thêm yêu cầu xác minh domain bằng DNS TXT và đối chiếu tenant Entra, chính sách doanh nghiệp có xác nhận, kiểm tra khi mời/tham gia và truy cập; không tự ghép tài khoản theo email.
- Tách namespace Preview `preview-v8-auth2/` để phiên bản cũ không truy cập cùng dữ liệu doanh nghiệp đã áp dụng chính sách mới; không tự chuyển dữ liệu thử cũ.
- Làm mới cache PWA và bổ sung kiểm thử luồng tạo tài khoản, đăng nhập, xác thực hai bước, đăng xuất và mất kết nối với kho giả lập.
- Google/Microsoft OAuth, DNS/tenant thật, dịch vụ Preview sau khi cấu hình và bản cài Android/iOS vẫn cần kiểm thử thực tế. Tài khoản cũ chưa tự ghép với Microsoft; chưa phát hành production.

## Sửa build Vercel V8.0.0-alpha.2

- Chạy Ignored Build Step không phụ thuộc thư mục làm việc, giữ quy tắc Preview và production alpha.
- Tương thích cả lệnh Ignored Build Step cũ trong dashboard, và chặn build alpha trên Vercel ngoài Preview nếu bước bỏ qua bị lỗi.
- Khai báo cài theo lockfile và kiểm tra dependencies trước build. Nếu bước cài bị bỏ qua, build thử cài thiếu gói rồi chạy lại các kiểm thử.
- Hướng dẫn đặt Root Directory là gốc repository và Output Directory là `public`.

## Tích hợp V8.0.0-alpha.2 trên main

- Hợp nhất mã V8 alpha.2 và quy trình build iOS từ nhánh sửa lỗi. Không đổi nhãn alpha hay công bố bản ổn định.
- Áp dụng bản sửa PGlite cho build V8, giữ các bài kiểm thử PostgreSQL khi cài chỉ production.
- Kiểm thử tổ chức mẫu V6.0.1 với API V8 trên Blob giả lập và PGlite, bao gồm phạm vi xem và cập nhật nhiệm vụ. Không kiểm thử trên dữ liệu doanh nghiệp thật.
- Mở workflow iOS cho nhánh tích hợp và main. Bản simulator và archive thiết bị chưa ký không phải ứng dụng đã nghiệm thu trên iPhone.
- Bỏ qua Git deployment production của bản alpha để duy trì điều kiện nghiệm thu trước phát hành. Vercel Preview vẫn chạy.
- OAuth nhà cung cấp thật, đồng bộ bảng tính thật, ký iOS và kiểm thử trên thiết bị vẫn cần cấu hình và nghiệm thu. Không tự chuyển dữ liệu từ preview sang production.

## V8.0.0-alpha.2 · Thử nghiệm nội bộ
Đăng nhập OIDC web, ngoại lệ V8 sang bảng tính có xác nhận, môn và lịch thi liên kết trợ lý, tăng cỡ chữ, hàng đợi PWA, chia sẻ tệp qua native. Chi tiết và giới hạn trong docs/v8/05-ALPHA2.md.

## V8.0.0-alpha.1 — chưa phát hành ổn định
- Rà soát yêu cầu gốc và kiến trúc, thiết kế responsive trước code (docs/v8).
- Timeline thống nhất, giữ form tuần, tháng, 5 điều hướng chung.
- Lịch cơ sở/lặp/ngoại lệ/nhật ký actual, sức khỏe, bù đắp có xác nhận và tôn trọng hạn.
- Native Capacitor local assets và CI nội bộ. Chưa nghiệm thu OAuth, thiết bị vật lý hoặc doanh nghiệp thật; không merge main.
- Kiểm thử và giới hạn: docs/v8/04-BIEN_BAN_KIEM_THU_ALPHA.md.

# Nhật ký cập nhật Time-Life

Mỗi bản phát hành có nhánh riêng. Nhật ký ghi theo nhóm tính năng mới, cải tiến, sửa lỗi, kiểm thử và giới hạn còn lại. Ngày theo giờ Việt Nam.

## [7.5.1] — 2026-12-24 · Mobile installation

- Bổ sung nút Cài ứng dụng, hướng dẫn theo Android/iOS/iPadOS/PC, dùng lời mời cài đặt gốc của trình duyệt khi khả dụng; không nhầm PWA với APK/IPA.
- Manifest có id/scope, tiếng Việt, biểu tượng maskable, Apple touch icon, vùng an toàn màn hình và cache giao diện mới; API vẫn không lưu trong service worker.
- Android companion API 23–35: mở web HTTPS qua trình duyệt/Custom Tab, hẹn giờ tập trung offline 25/50 phút, thông báo kết thúc cục bộ tùy quyền. APK thử nghiệm đã được biên dịch, căn chỉnh và kiểm tra chữ ký. Không chứa khóa ký chính thức, chưa test thiết bị thật.
- iOS/iPadOS companion SwiftUI iOS 16+, hẹn giờ và UserNotifications; XcodeGen + workflow compile không ký. Cần Mac và Team Apple để cài thiết bị/TestFlight. Không có IPA đã ký; chưa kiểm thử trên iOS thật.
- Đây là companion native và PWA toàn chức năng, không phải bản viết lại toàn bộ web bằng native. Dữ liệu hẹn giờ native chỉ ở máy. Không đồng bộ nền; không thay đổi OAuth, Excel gốc, main hoặc production.

## [7.5.0] — 2026-12-24 · Life & Work Transition

- Màn hình Hôm nay hiển thị nhịp cá nhân, chuẩn bị ca, công việc, nghỉ giữa ca và giai đoạn chuyển về thời gian cá nhân; cho phép tự khép ca và mở lại đề xuất. Không tự gửi báo cáo, đổi trạng thái nhiệm vụ hay đồng ý OT.
- Lịch 7 ngày giữ nguyên bố cục, thêm bảng đối chiếu riêng theo ca thực tế, ngày nghỉ, ca đêm và OT đã bắt đầu/ghi nhận. Cảnh báo xung đột với học, ngủ, thể thao, nghỉ và phiên tập trung. Không gửi tên hoạt động riêng cho doanh nghiệp.
- Trợ lý học kiểm tra ca và giờ nghỉ của mọi doanh nghiệp người dùng tham gia trước khi đề xuất, xác nhận hoặc bắt đầu. Phiên trùng lịch có thể đề xuất dời trong phạm vi kế hoạch đang xem, giữ phiên cũ nếu từ chối hoặc dữ liệu thay đổi. Không chèn vào giờ ngủ hoặc ép bù thể thao.
- Ngoại tuyến/mất dữ liệu ca: báo chưa xác minh, không tạo/xác nhận phiên tập trung mới. Trạng thái khép ca chỉ lưu trên thiết bị. Giờ Việt Nam; lấy dữ liệu ca khi mở ứng dụng và mỗi 30 giây ở Hôm nay. Không thay đổi Excel gốc, không thêm quyền truy cập doanh nghiệp vào lịch riêng.
- Kiểm thử ca chuẩn, ca đêm, ca cuối tuần, ca nghỉ, OT được duyệt/chủ động bắt đầu, bảo vệ lịch riêng và giao diện.

## [7.4.0] — 2026-12-24 · Intelligent Workday

Nhánh `release/v7.4.0` kế thừa V7.3.0. Preview dùng vùng dữ liệu preview-v7. Không thay đổi production.

- Hôm nay tự chuyển theo ca trong lúc mở ứng dụng, kiểm tra lại mỗi 30 giây. Doanh nghiệp → Ngày làm việc cho phép xem ca, bắt đầu, tạm dừng, tiếp tục, chuyển việc có xác nhận, cập nhật và trình nghiệm thu. Điều kiện an toàn do người giao đánh dấu. Không tự dừng công việc hiện trường.
- Kế hoạch ưu tiên việc đang thực hiện và hạn trong ca, sau đó xét quan trọng 25, hạn/SLA 25, phụ thuộc 20, khẩn 15, cùng ngữ cảnh 10, mục tiêu riêng 5. Ước tính theo phút. Ca chuẩn giữ dự phòng tối đa 30 phút, có thể đặt riêng theo ngày. Chỉ khi chủ động bắt đầu mới dùng phần dự phòng. Cảnh báo nguy cơ, không tự đổi hạn.
- Ghi họp, di chuyển, kiểm tra và việc phát sinh, hủy khung giờ, phản hồi khó khăn, yêu cầu hỗ trợ và bàn giao qua quản lý. Cảnh báo trước giao việc tính cho ca hiện tại, kỹ năng so khớp tên do quản lý nhập. Ca đêm, ca xoay và nghỉ đặt riêng từng ngày theo giờ Việt Nam. OT chỉ áp dụng ca chuẩn khi có rủi ro. Lịch phối hợp 7 ngày vẫn dùng khung ban ngày.
- Chốt báo cáo từ 30 phút cuối ca, cần người dùng xác nhận và quản lý trực tiếp xác nhận đã nhận. Số liệu chốt theo thời điểm gửi. Xem chênh lệch giờ công và lịch sử tập trung. Điểm thành tích cá nhân ghi nhận thói quen, nghỉ và hoạt động phát triển bản thân, không thưởng OT.
- Nhật ký ca là dữ liệu công việc. Mục tiêu đánh dấu riêng và tên việc cá nhân không gửi qua API doanh nghiệp. Tải quản lý tính theo dữ liệu của từng tổ chức. Việc tự ghi trên thiết bị hiển thị riêng. Không tối ưu chéo nhiều công ty, không tự phân ca lặp, không có thông báo khi đóng app.
- Kiểm thử mô phỏng DOM, API và dữ liệu ca, gồm tình huống 480 phút trừ 60 phút họp và 60 phút dự phòng, 420 phút việc cần làm, thiếu 60 phút.

## [7.3.0] — 2026-12-24

Nhánh `release/v7.3.0` từ V7.2.0. Chỉ triển khai Preview, giữ nguyên main.

- Cộng đồng → Bảng tin. Đăng văn bản hoặc một ảnh JPEG, PNG, WebP đến 12 MB. Ảnh nén lại thành JPEG, lưu Blob riêng và kiểm tra quyền khi đọc. Chọn chỉ mình tôi, bạn bè, nhóm hoặc tổ chức có tư cách hoạt động (trừ khách). Bình luận, xóa bình luận, chia sẻ tham chiếu kèm lời nhắn trong phạm vi gốc. Xóa bài gốc gỡ cả lượt chia sẻ.
- Doanh nghiệp → Ca & OT. Ca ngày thường giờ Việt Nam, mặc định 08–17 giờ nghỉ 12–13 giờ, tải 480 phút, trần OT 120 phút, ngưỡng tự duyệt 0 phút. Đây là giá trị mẫu có thể cấu hình. Quản lý trực tiếp duyệt. Người dùng tự đề nghị, rút, xác nhận tính lại và ghi phút thực tế. Không tự tính lương, cấp nghỉ bù hay đánh giá KPI.
- Lời nhắc trong Hôm nay khi đang mở ứng dụng trong 60 phút sau ca, có việc và không bật chế độ yên lặng. Chọn nghỉ lưu trên thiết bị. Kiểm tra lịch cá nhân trên máy khi đề nghị và bắt đầu. Dữ liệu công ty được tải lại định kỳ, không có thông báo nền.
- Giao việc theo phút, chia nhỏ hoặc liền mạch, SLA, một việc tiền nhiệm và việc con. Tính chuỗi phút còn lại, ưu tiên việc chặn, tách phần thiếu giờ. Không tự đổi hạn hay người nhận. Hệ số cho việc mới dựa trên 3–10 mẫu đã nghiệm thu có phút thực tế, giới hạn 0,75–2. Lý do đổi hạn lưu riêng.
- Giới hạn: chưa hỗ trợ ca đêm, lịch nhiều múi giờ, tối ưu toàn danh mục hay tự xếp lịch reviewer. Kiểm thử tự động dùng dữ liệu mô phỏng, cần thử thêm trên điện thoại và dịch vụ thật.

## [7.2.0] — 2026-12-24

Nhánh `release/v7.2.0` từ V7.1.0. Không cập nhật main hoặc production.

- Cá nhân → Hôm nay hoặc Lịch 7 ngày → Hiện việc công ty. Gợi ý một phiên 30 phút mỗi việc có thể xử lý mỗi tuần. Đối chiếu ca làm, giờ nghỉ, lịch công việc, ngày nghỉ ưu tiên, cảnh báo sức khỏe của mẫu bảng tính và phiên cá nhân. Chỉ giờ đã xác nhận mới được ghi vào lớp hiển thị cục bộ, tách theo tài khoản và nguồn lịch. Không ghi ngược vào bảng tính hay tổ chức. Chọn Cập nhật khi lịch thay đổi.
- Doanh nghiệp → Gantt. Thêm mốc, đánh dấu hoàn thành, liên kết OKR. Mở thẻ việc do mình giao để đặt ngày bắt đầu, số giờ trực tiếp, một việc tiền nhiệm cùng dự án và OKR. Chặn chu trình, không cho nhận việc trước nghiệm thu tiền nhiệm. OKR vẫn cập nhật KR riêng.
- Nguồn lực tính giờ còn lại theo tiến độ cho việc trễ hoặc đến hạn trong 7 ngày. Mặc định 40 giờ, thay đổi theo người. Hiện riêng việc thiếu ước tính. Gợi ý hỗ trợ cùng đơn vị dựa trên giờ trống trong phạm vi được xem, chưa xét kỹ năng hay lịch riêng. Người quản lý quyết định phân bổ.
- Báo cáo định kỳ → chốt → trình theo tuyến quản lý đến quản trị tổ chức. Cho phép trả lại và trình giải thích mới, giữ nguyên số liệu đã chốt. Lịch sử lưu theo từng cấp. Điều hành dành cho quản trị và giám đốc.
- Kiểm thử logic và mô phỏng giao diện, không thay thế thử nghiệm thiết bị thật. Preview dùng chung vùng preview-v7 với các bản V7.

## [7.1.0] — 2026-12-24

Nhánh `release/v7.1.0` · Kế thừa V7.0.0, không thay đổi main hoặc production.

- Dự án: tạo, quản lý phụ trách, hạn, gắn nhiệm vụ có sẵn hoặc giao mới; việc con kế thừa dự án; đóng khi không còn việc mở; kiểm tra phạm vi cấp dưới và thời hạn trên máy chủ.
- Kanban sáu trạng thái; lọc theo dự án/đơn vị; mở thẻ để xử lý theo quyền hiện hành, không kéo thả bỏ qua nghiệm thu.
- Tiến độ phòng ban: đếm nhiệm vụ (kể cả việc con), quá hạn, chờ duyệt, tỷ lệ nghiệm thu loại trừ việc hủy và đúng hạn trong phạm vi được xem.
- Báo cáo tuần/tháng đã kết thúc theo hạn công việc, nhắc trong ứng dụng, chốt bản tổng hợp bất biến theo số liệu tại thời điểm chốt, xuất XLSX/CSV phòng ban hoặc in PDF; không gửi tự động và không tái dựng dữ liệu quá khứ.
- Tương thích dữ liệu cũ (trường mới tùy chọn), tiếp tục sử dụng không gian preview V7. Kiểm thử quyền, hạn, kỳ giao năm/tháng nhuận, snapshot, bộ lọc giao diện và các tính năng cũ.

## [7.0.0] — 2026-12-24

Nhánh: `release/v7.0.0` · Phát triển từ `release/v6.1.0`, không cập nhật main.

### Bổ sung
- Trợ lý cá nhân/doanh nghiệp theo quy tắc, tổng hợp nhiệm vụ, phiên tập trung, mục tiêu và việc ưu tiên; bảo vệ ngày nghỉ do người dùng chọn; chọn chiến lược hạn gần hoặc cân bằng mức quan trọng; đề xuất 14 ngày đối với lịch cá nhân.
- Mục tiêu cá nhân định lượng, cập nhật số thực tế, lưu trữ/mở lại, huy hiệu tiến độ dựa trên dữ liệu thực hiện được ghi nhận.
- OKR doanh nghiệp: giao mục tiêu theo phân cấp, các KR đo được, cập nhật/ghi chú, kết thúc mục tiêu, lịch sử, xuất CSV; kiểm tra quyền phía máy chủ, không trộn mục tiêu cá nhân.
- Đồng bộ dữ liệu lịch cá nhân, checklist, nhiệm vụ, môn học, phiên cá nhân, mục tiêu và tùy chọn trợ lý qua API riêng theo tài khoản. Bật có xác nhận, tự kiểm tra 45 giây khi mở app và không nhập liệu; CAS chống ghi đè, xử lý xung đột có lựa chọn và giữ một bản dự phòng.
- Thông báo trong app: nhiệm vụ/ mục tiêu đến hạn hoặc quá hạn, phiên tập trung sắp tới, việc doanh nghiệp cần xử lý theo quyền; có đọc, hoãn 1 giờ, tắt nhắc và chọn 15/30/60 phút trước phiên.

### Sửa lỗi và cải tiến sau V6.1.0
- Khi bỏ một gợi ý, cộng lại phần phút chưa được phân bổ; hỗ trợ xem lại phạm vi 14 ngày, kiểm tra ngày ưu tiên nghỉ trước xác nhận và bắt đầu.
- Dữ liệu lịch mẫu V6 dùng chung trên thiết bị được tách theo tài khoản, giữ bản cũ để người dùng chủ động sao chép. Không trộn lịch khách, tài khoản khác và dữ liệu công ty.
- Bảo vệ truy cập checklist ngoài vùng dữ liệu, xác thực tên/hạn/thời lượng nhiệm vụ, cập nhật mục tiêu không ghi đè dữ liệu mới từ tab khác.
- Cache PWA cập nhật, thêm điều hướng trợ lý, mục tiêu, thông báo, OKR, đồng bộ; giữ form lịch 7 ngày và các nút báo cáo.
- Preview V7 dùng namespace dữ liệu riêng khi Vercel đặt môi trường preview. Không đổi production, không di chuyển Neon hoặc Blob hiện tại.

### Kiểm thử và giới hạn
- Kiểm thử core, render/UI bằng mô phỏng DOM, API Blob/PostgreSQL giả lập, phân quyền OKR, xung đột và dự phòng đồng bộ; chạy lại bộ kiểm thử V6.
- Chưa có lỗi cụ thể do người dùng báo; các lỗi trên là lỗi tìm được trong rà soát kỹ thuật. Chưa kiểm thử trực tiếp hai thiết bị thật, OAuth/Neon live, thông báo nền hoặc kiểm thử hình ảnh trên Android/iOS.
- Đồng bộ không bao gồm bảng tính/phiên của bảng tính, đồng hồ đang chạy, dấu đã đọc/hoãn. Trợ lý theo quy tắc, chưa dùng AI/LLM; không tự điều chỉnh lịch doanh nghiệp hoặc giao việc.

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
