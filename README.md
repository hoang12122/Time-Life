# Nhịp Ngày V8.0.0-alpha.2 · Time-Life

> Good for you, Manage time, Good for live

Xem [CHANGELOG.md](CHANGELOG.md) và [RELEASE_WORKFLOW.md](RELEASE_WORKFLOW.md) để theo dõi các phiên bản và quy trình cập nhật.

Ứng dụng quản lý thời gian cá nhân, học tập và công việc doanh nghiệp bằng tiếng Việt. Giao diện web responsive, hỗ trợ cài đặt PWA trên PC, Android và iOS.

Mã trên `main` tích hợp V8 alpha.2, bản sửa build Vercel và quy trình đóng gói iOS. Đây là bản tích hợp để kiểm thử, chưa phải V8.0.0 ổn định. OAuth Google/Microsoft cần cấu hình riêng trên máy chủ. Đồng bộ Excel/Sheets, thông báo và cài đặt trên thiết bị thật cần nghiệm thu theo [hướng dẫn V8](docs/v8/05-ALPHA2.md). App native mặc định chạy ngoại tuyến nếu chưa cấu hình API. Bản archive iPhone chưa ký không cài được trên thiết bị.

Để giữ điều kiện chỉ phát hành sau nghiệm thu, `vercel.json` bỏ qua Git deployment production khi phiên bản còn alpha. Preview vẫn được build. Bước kiểm tra dùng lệnh trực tiếp, có thể chạy trong thư mục gốc hoặc `public`. Nếu `VERCEL_ENV` không được Vercel cung cấp, bước build được bỏ qua để tránh triển khai nhầm. Build cũng kiểm tra lại môi trường trước khi cài gói: nếu bước bỏ qua bị lỗi hoặc bị bỏ qua và môi trường Vercel không phải Preview, build sẽ dừng có chủ đích. Người quản lý phát hành cần kiểm tra và bỏ các chốt này khi bản ổn định đã đạt điều kiện; chúng không thay thế kiểm soát quyền triển khai.

Trong Vercel chọn Root Directory là thư mục gốc của repository, không chọn `public`: các hàm trong `api/` phải nằm ở gốc project để được triển khai. Thư mục `public` là Output Directory. Cấu hình của repository dùng `npm ci --include=dev` để cài các gói theo lockfile và `npm run build` để chạy kiểm thử. Nếu bước cài bị bỏ qua và thiếu gói, build sẽ thử cài từ lockfile và báo lỗi nếu việc cài thất bại. Kiểm tra cả cài đặt Override trong dashboard và đảm bảo project có quyền truy cập thư mục nguồn.

Nếu dashboard vẫn ghi Ignored Build Step cũ là `node scripts/ignore-alpha-production.cjs`, thay bằng lệnh trong `vercel.json`: `node -e "process.exit(process.env.VERCEL_ENV === 'preview' ? 1 : 0)"`. Bật quyền truy cập System Environment Variables để Vercel cung cấp `VERCEL_ENV`. Kiểm tra deployment Preview và production thực tế sau khi đổi; bước này áp dụng cho Git deployment, không thay thế việc kiểm soát quyền phát hành.

Không tự sao chép dữ liệu preview vào production. Kiểm tra quyền và sao lưu trước khi chuyển dữ liệu thật. Lịch và thông tin học tập cá nhân chỉ đồng bộ giữa thiết bị khi người dùng bật đồng bộ, có đăng nhập và xử lý xung đột nếu có. Các ghi chú phiên bản cũ bên dưới mô tả chức năng tương ứng tại thời điểm phát hành.

## Chức năng

- Lịch 7 ngày, checklist, nhiệm vụ, môn học, đồng hồ tập trung.
- Kết nối bảng tính Excel Online / OneDrive hoặc Google Sheets theo mẫu PMS V2.0; chỉ đọc mặc định, ghi khi người dùng cho phép.
- Không gian cộng đồng, hồ sơ, bạn bè, nhóm, tương tác, nhắn tin; MFA cho tài khoản Nhịp ngày.
- Tổ chức và phân cấp giao việc, nghiệm thu, đổi hạn, lịch sử, kiểm tra quyền phía máy chủ.
- Gợi ý việc đúng ca làm, theo ưu tiên, mức quan trọng, hạn và trạng thái; người dùng chủ động mở, bỏ qua hoặc tùy chỉnh. Không tự ý đổi lịch hay trạng thái.
- Báo cáo cá nhân và doanh nghiệp theo kỳ; lọc ngày giao, hạn, nghiệm thu, người nhận, đơn vị, trạng thái; Excel (.xlsx) nhiều sheet, CSV chi tiết, In / Lưu PDF. Excel tạo ở trình duyệt, không tải dữ liệu báo cáo lên dịch vụ khác.
- Chỉ tính tỷ lệ checklist trên mục đã đánh giá có áp dụng. Báo cáo doanh nghiệp phản ánh trạng thái hiện tại của công việc trong phạm vi phân quyền, không tái dựng lịch sử tại ngày kết thúc kỳ. Tỷ lệ nghiệm thu loại việc hủy; đúng hạn chỉ tính việc có ngày nghiệm thu.

## Kế hoạch tập trung (V6.1.0)

- Cá nhân → Kế hoạch (hoặc Hôm nay → Mở kế hoạch). Thêm bài tập hoặc tự học có thời lượng, hạn, mức quan trọng và mục tiêu. Chọn tối đa 30, 60 hoặc 90 phút/ngày rồi tạo gợi ý.
- Gợi ý chia các phiên tối đa 30 phút, cách nhau ít nhất 30 phút. Chỉ dùng khung tự học, bài tập hoặc trống chung, không tự đổi lịch trường, nghỉ ngơi, ngủ, thể thao hay công việc. Trong bản mẫu, nếu đã đổi lịch thành nghỉ học, có thể chủ động cho phép dùng 19:00–20:30.
- Bảng tính PMS V2.0: đọc tuần đang mở, ô lịch không cảnh báo và chưa được gắn nhiệm vụ cụ thể, cảnh báo nghỉ, số phút thực tế/còn lại trong Nhiệm vụ tồn đọng; ngày cần ưu tiên nghỉ bị loại. Không chỉnh sửa công thức hoặc form 7 ngày.
- Xác nhận hoặc bỏ qua từng gợi ý; kiểm tra lại nguồn lịch và số phút trước khi xác nhận/bắt đầu. Phiên bị trùng hoặc đổi lịch được đánh dấu cần kiểm tra; bỏ phiên và tạo lại gợi ý. Phiên quá hạn chưa ghi nhận được đưa trở lại số phút cần xếp, có thể chuyển sang tuần sau. Giờ nghỉ không bị ép bù.
- Phiên tập trung lưu theo tài khoản và nguồn lịch, không tự đánh dấu nhiệm vụ gốc hoàn tất. Phiên lịch cá nhân có thể đồng bộ giữa thiết bị khi người dùng bật đồng bộ. Phiên gắn với bảng tính hiện lưu trên trình duyệt, không ghi trực tiếp vào workbook. Với Excel, dùng số phút lớn hơn giữa phút thực tế trong bảng và phút đã ghi nhận cục bộ để tránh tính hai lần; nếu hai nguồn là các phiên khác nhau, kết quả còn lại có thể cao hơn thực tế.
- Khi đang ở giờ làm, thẻ gợi ý việc doanh nghiệp có danh sách 10 việc ưu tiên đầu tiên; chọn một việc cụ thể để xem hoặc mở. Không thay đổi điểm ưu tiên hay quyền giao việc.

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
- Bản V6.1.0 không tự động gửi báo cáo, không thay đổi bảng tính để xuất báo cáo.

## Kiểm thử

npm test chạy kiểm thử ngày/kỳ, tỷ lệ báo cáo, xuất dữ liệu, phân quyền và luồng giao việc, API Blob/PostgreSQL giả lập, xác thực MFA và cộng đồng. Vercel chạy lại các kiểm thử trước khi build.

## V7.0.0 · Trợ lý, mục tiêu, OKR và đồng bộ

### Cách trải nghiệm
1. **Cá nhân → Trợ lý** (hoặc Hôm nay → Trợ lý): xem nhiệm vụ đến hạn, phiên tiếp theo, mục tiêu và việc doanh nghiệp. Chọn ngày ưu tiên nghỉ hoặc chiến lược theo hạn/cân bằng. Trợ lý dựa trên quy tắc, không gọi mô hình AI.
2. **Kế hoạch**: tạo gợi ý tuần hoặc 14 ngày với lịch cá nhân. Bảng tính chỉ dùng tuần đang mở; không đổi lịch, ép bù thể thao hay ghi đè giờ ngủ. Mỗi đề xuất cần xác nhận.
3. **Mục tiêu**: tạo mục tiêu định lượng, cập nhật kết quả, lưu trữ/mở lại. Thành tích được tính từ checklist nghỉ ngơi, các phiên cá nhân đã ghi nhận trong tuần và mục tiêu đã đạt. Không chia sẻ với tổ chức.
4. **Doanh nghiệp → OKR**: người quản lý giao mục tiêu cho bản thân hoặc cấp dưới; mỗi mục tiêu có tối đa 3 KR trên giao diện (API hỗ trợ tối đa 5). Người chịu trách nhiệm cập nhật số liệu và ghi chú; người giao kết thúc mục tiêu. Tiến độ là trung bình tỷ lệ hoàn thành KR tăng dần, giới hạn 100%; giữ lịch sử và xuất CSV. Không tự nghiệm thu nhiệm vụ.
5. **Thông báo**: danh sách nhiệm vụ, mục tiêu, phiên sắp tới và việc thuộc quyền xử lý. Đọc/chưa đọc, hoãn 1 giờ, nhắc phiên trước 15/30/60 phút, tắt nhắc. Nhắc nhẹ trong ứng dụng khi mở trang, không phải web push hoặc nhắc nền.
6. **Lưu trữ → Quản lý đồng bộ**: đăng nhập Nhịp ngày, bật đồng bộ có xác nhận. Mỗi thiết bị kiểm tra định kỳ 45 giây khi đang mở ứng dụng và không nhập liệu. Trên thiết bị mới, nếu hai bản khác nhau, chọn giữ bản máy chủ hoặc bản cục bộ; có bản dự phòng cục bộ của bản bị thay thế. Với dữ liệu V6.1 trên trình duyệt, chọn sao chép lịch mẫu cũ chỉ khi dữ liệu thuộc về bạn.

### Phạm vi đồng bộ và quyền riêng tư
- Đồng bộ lịch cá nhân không kết nối bảng tính, checklist, nhiệm vụ, môn học, phiên tập trung của lịch cá nhân, mục tiêu và tùy chọn trợ lý theo tài khoản. Không tự chuyển dữ liệu khách vào tài khoản, không tải nội dung bảng tính, OAuth token hoặc dữ liệu doanh nghiệp vào kho cá nhân.
- Đồng hồ đang chạy, lịch phiên tập trung gắn bảng tính và dấu đã đọc/hoãn thông báo không đồng bộ. Google Sheets/Excel vẫn cần OAuth, quyền truy cập đúng và giữ nguyên mẫu V2.0. Chưa triển khai push nền OS, tích hợp AI/LLM, số liệu OKR giảm dần, trọng số KR hay phê duyệt OKR riêng.
- API xác thực cookie HttpOnly, tự xác định user ID từ phiên, khóa phiên bản khi ghi; dữ liệu cá nhân tối đa 450 KB mỗi tài khoản. Dùng Blob riêng tư hoặc PostgreSQL tùy cấu hình, không tự di chuyển dữ liệu cũ. OKR thêm trường tùy chọn vào tổ chức cũ; không đổi bảng tính.
- Môi trường Vercel preview V7 dùng tiền tố kho `preview-v7/` khi `VERCEL_ENV=preview`, để tài khoản, dữ liệu tổ chức và dữ liệu cá nhân thử nghiệm tách riêng production. Tạo tài khoản thử riêng trên preview; không dùng tài liệu/công việc thật. Không thay đổi cấu hình datastore production. Kiểm tra biến môi trường hệ thống trước khi đưa vào sử dụng thật.

### Kiểm thử V7
`test-life.cjs` kiểm thử snapshot, dữ liệu sai, xung đột, nhắc việc, thành tích, OKR và quyền; `test-shell.cjs` kiểm thử luồng render/navigation và đồng bộ bằng DOM/API mô phỏng; `test-api.cjs` kiểm thử server với Blob/PostgreSQL giả lập, phân lập tài khoản và phiên bản. Các bài kiểm thử cũ vẫn chạy khi build. Kiểm thử UI trình duyệt thật/multi-device thật, OAuth và Neon live cần tài khoản và môi trường được cấp quyền.

## V7.1.0 · Quản lý dự án
Vào Doanh nghiệp → Thử giao việc mẫu hoặc đăng nhập. Dự án, Kanban, Phòng ban và Báo cáo định kỳ sử dụng chung luồng giao việc và quyền hiện có. Báo cáo chốt tuần/tháng trước bằng giờ Việt Nam; xuất Excel, CSV phòng ban hoặc in PDF. Chỉ nhắc trong ứng dụng, không gửi tự động. Tỷ lệ đếm việc, không phải tỷ lệ theo khối lượng.

## V7.2.0 · Lịch phối hợp và điều hành
Xem [hướng dẫn V7.2.0](CHANGELOG.md). Để thử nhanh, chọn Doanh nghiệp → Thử giao việc mẫu. Chuyển vai trò sang Giám đốc để xem Điều hành, sang Nhân viên để thử Lịch 7 ngày → Hiện việc công ty. Các thay đổi trong tổ chức mẫu không ghi vào máy chủ.

## V7.3.0 · Ca làm, OT và bảng tin
Mở Cộng đồng → Bảng tin để đăng ảnh và bình luận. Mở Doanh nghiệp → Ca & OT để xem chính sách ca, đề nghị tự nguyện và phê duyệt. Xem [nhật ký](CHANGELOG.md) để biết điều kiện, dữ liệu và giới hạn.

## V7.4.0 · Intelligent Workday
Vào Doanh nghiệp → Thử giao việc mẫu → Ngày làm việc. Chọn vai trò quản lý để đặt ca, cập nhật kỹ năng và thử giao việc. Hôm nay theo dõi ca tự động khi mở ứng dụng. Xem [nhật ký](CHANGELOG.md) để biết phạm vi và quy tắc tính.

## V7.5.0 · Life & Work Transition

Hôm nay hiển thị nhịp hiện tại, khung riêng tiếp theo, chuẩn bị ca, nghỉ giữa ca và khép lại công việc. Lịch 7 ngày giữ mẫu, thêm bảng đối chiếu riêng. Trợ lý phiên học kiểm tra ca thực theo ngày (kể cả ca đêm và OT đã chủ động bắt đầu); không tự thay đổi cam kết riêng. Trạng thái khép ca lưu riêng trên thiết bị, không gửi doanh nghiệp. Khi dữ liệu ca không tải được, không xác nhận phiên học mới.

## V7.5.1 – Mobile installation

Mở Preview tại https://nhip-ngay-pms-7427-mobile-v751.vercel.app/ trên Android Chrome hoặc iOS Safari và chọn Cài ứng dụng. Bộ companion native Android/iOS và hướng dẫn build/ký/cài thử nằm trong [mobile/README.md](mobile/README.md). Bản iOS cần Xcode và Team ký, bản Android thử nghiệm không phải bản Play Store. Cùng backend web; hẹn giờ native không tự đồng bộ.
